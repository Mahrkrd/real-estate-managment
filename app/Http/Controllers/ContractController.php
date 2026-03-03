<?php

namespace App\Http\Controllers;

use App\Models\Contract;
use App\Services\ContractService;
use Illuminate\Http\Request;

class ContractController extends Controller
{
    protected $contractService;

    public function __construct(ContractService $contractService)
    {
        $this->contractService = $contractService;
    }

    public function index(Request $request)
    {
        \Illuminate\Support\Facades\DB::statement('SET SESSION sort_buffer_size = 67108864');
        $user  = $request->user();
        $query = Contract::with('admin', 'client', 'listing', 'landContract', 'financeContract')->orderByDesc('id');

        // Regular admins only see their own contracts
        if ($user && $user->role !== 'super_admin') {
            $query->where('admin_id', $user->id);
        }

        $perPage = min((int) $request->get('per_page', 100), 500);
        $page    = max(1, (int) $request->get('page', 1));
        $total   = $query->count();
        $items   = (clone $query)->skip(($page - 1) * $perPage)->take($perPage)->get();

        return response()->json([
            'data'         => $items,
            'total'        => $total,
            'per_page'     => $perPage,
            'current_page' => $page,
            'last_page'    => (int) ceil($total / max(1, $perPage)),
        ]);
    }

    public function store(Request $request)
    {
        $data = $request->all();

        // Support camelCase keys from frontend
        $camelToSnake = [
            'contractNumber'  => 'contract_number',
            'contractDate'    => 'contract_date',
            'salePrice'       => 'sale_price',
            'sellerName'      => 'seller_name',
            'sellerPhone'     => 'seller_phone',
            'buyerName'       => 'buyer_name',
            'buyerPhone'      => 'buyer_phone',
            'contractType'    => 'contract_type',
            'listingId'       => 'listing_id',
            'contractLang'    => 'language',
            'contract_lang'   => 'language',
        ];
        foreach ($camelToSnake as $camel => $snake) {
            if (isset($data[$camel]) && !isset($data[$snake])) {
                $data[$snake] = $data[$camel];
            }
        }

        // Auto-generate contract number if not provided (will be regenerated in transaction if needed)
        if (empty($data['contract_number'])) {
            $year = date('Y');

            // Get the absolute latest contract (including hidden ones) by contract_number
            $latestContract = Contract::where('contract_number', 'LIKE', "CNT-{$year}-%")
                ->orderByDesc('contract_number')
                ->first();

            if ($latestContract && $latestContract->is_hidden) {
                // The last contract was hidden — reuse its number
                $data['contract_number'] = $latestContract->contract_number;
                // Remove the hidden placeholder so the new contract takes its number
                $latestContract->landContract()->delete();
                $latestContract->financeContract()->delete();
                $latestContract->delete();
            } else {
                // No hidden gap — increment from the latest contract number
                $nextSeq = 1;
                if ($latestContract) {
                    $parts = explode('-', $latestContract->contract_number);
                    if (count($parts) >= 3) {
                        $nextSeq = (int)$parts[2] + 1;
                    }
                }
                $data['contract_number'] = "CNT-{$year}-" . str_pad($nextSeq, 5, '0', STR_PAD_LEFT);
            }
        }

        if (empty($data['contract_date'])) {
            $data['contract_date'] = date('Y-m-d');
        }

        // Normalize contract_type — frontend may send 'sale' or 'standard'
        if (empty($data['contract_type'])) {
            $data['contract_type'] = 'standard';
        }
        if (!in_array($data['contract_type'], ['standard', 'land', 'finance'])) {
            $data['contract_type'] = 'standard';
        }

        // Auto-create/find client from buyer_phone if client_id missing
        if (empty($data['client_id']) && !empty($data['buyer_phone'])) {
            $client = \App\Models\Client::firstOrCreate(
                ['phone' => $data['buyer_phone']],
                [
                    'name'          => $data['buyer_name'] ?? 'Unknown Client',
                    'client_number' => ((int) \App\Models\Client::max('client_number')) + 1,
                ]
            );
            $data['client_id'] = $client->id;
        }

        // Also ensure sale_price has a value
        if (empty($data['sale_price'])) {
            $data['sale_price'] = $data['paid_amount'] ?? $data['amount'] ?? $data['totalAmount'] ?? 0;
        }

        // Validate using $data (not $request) so our auto-set fields are included
        $validator = \Illuminate\Support\Facades\Validator::make($data, [
            'client_id'       => 'required|exists:clients,id',
            'listing_id'      => 'nullable|exists:listings,id',
            'contract_number' => 'required|string|unique:contracts,contract_number',
            'contract_date'   => 'required|date',
            'sale_price'      => 'required|numeric|min:0',
            'status'          => 'sometimes|string',
            'language'        => 'sometimes|string|max:20',
            'contract_type'   => 'required|string|in:standard,land,finance',
            'seller_name'     => 'nullable|string|max:255',
            'seller_phone'    => 'nullable|string|max:50',
            'buyer_name'      => 'nullable|string|max:255',
            'buyer_phone'     => 'nullable|string|max:50',
            'land_details'    => 'nullable|array',
            'finance_details' => 'nullable|array',
        ]);

        if ($validator->fails()) {
            \Illuminate\Support\Facades\Log::warning('Contract Validation Failed', [
                'errors' => $validator->errors()->toArray(),
                'data'   => $data,
            ]);
            return response()->json([
                'message' => 'Validation error',
                'errors'  => $validator->errors(),
            ], 422);
        }

        $data['admin_id'] = $request->user()->id;

        try {
            // Wrap in transaction to handle potential race conditions with contract number generation
            $contract = \Illuminate\Support\Facades\DB::transaction(function () use (&$data) {
                // If contract number collision occurs, retry with fresh sequence
                $attempts = 0;
                $maxAttempts = 5;
                
                while ($attempts < $maxAttempts) {
                    try {
                        // Generate fresh contract number on each retry attempt
                        if ($attempts > 0) {
                            $year = date('Y');
                            
                            // Use FOR UPDATE lock to get consistent view of last contract
                            $lastContract = Contract::where('contract_number', 'LIKE', "CNT-{$year}-%")
                                ->where('is_hidden', false)
                                ->lockForUpdate()
                                ->orderByDesc('contract_number')
                                ->first();
                            
                            $nextSeq = 1;
                            if ($lastContract) {
                                $parts = explode('-', $lastContract->contract_number);
                                if (count($parts) >= 3) {
                                    $nextSeq = (int)$parts[2] + 1;
                                }
                            }
                            
                            $data['contract_number'] = "CNT-{$year}-" . str_pad($nextSeq, 5, '0', STR_PAD_LEFT);
                        }
                        
                        return $this->contractService->createContract($data);
                        
                    } catch (\Illuminate\Database\QueryException $e) {
                        // Check if it's a duplicate key error (error code 23000 or 1062)
                        if ($e->getCode() == 23000 || strpos($e->getMessage(), 'Duplicate entry') !== false) {
                            $attempts++;
                            if ($attempts >= $maxAttempts) {
                                throw $e;
                            }
                            // Wait a tiny bit before retry (helps with concurrent requests)
                            usleep(10000 * $attempts); // 10ms, 20ms, 30ms, etc.
                            continue;
                        }
                        throw $e;
                    }
                }
                
                throw new \Exception('Failed to generate unique contract number after ' . $maxAttempts . ' attempts');
            });
            
            return response()->json($contract->load(['admin', 'client', 'listing', 'landContract', 'financeContract']), 201);
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::error('Contract Creation Error: ' . $e->getMessage());
            return response()->json(['message' => 'Server error: ' . $e->getMessage()], 500);
        }
    }

    public function show($id)
    {
        $contract = Contract::with('admin', 'client', 'listing', 'landContract', 'financeContract')->findOrFail($id);
        return response()->json($contract);
    }

    public function update(Request $request, $id)
    {
        $validated = $request->validate([
            'client_id'       => 'sometimes|required|exists:clients,id',
            'listing_id'      => 'sometimes|nullable|exists:listings,id',
            'contract_number' => 'sometimes|required|string|unique:contracts,contract_number,' . $id,
            'contract_date'   => 'sometimes|required|date',
            'sale_price'      => 'sometimes|required|numeric',
            'status'          => 'sometimes|string',
            'language'        => 'sometimes|string',
            'contract_type'   => 'sometimes|required|string|in:standard,land,finance',
            'seller_name'     => 'sometimes|nullable|string',
            'seller_phone'    => 'sometimes|nullable|string',
            'buyer_name'      => 'sometimes|nullable|string',
            'buyer_phone'     => 'sometimes|nullable|string',
            // Allow finance_details for any contract type (Step 2 attaches to Step 1 standard contract)
            'land_details'    => 'sometimes|nullable|array',
            'finance_details' => 'sometimes|nullable|array',
        ]);

        $contract = $this->contractService->updateContract($id, $validated);

        return response()->json($contract);
    }

    public function destroy($id)
    {
        $contract = Contract::findOrFail($id);
        $contract->delete();

        return response()->json(['message' => 'Contract deleted successfully']);
    }

    /**
     * Soft-hide request — only the LAST contract (by contract_number) may be hidden.
     * The contract stays in the DB with is_hidden = true.
     */
    public function hide(Request $request, $id)
    {
        $contract = Contract::findOrFail($id);

        if ($contract->is_hidden) {
            return response()->json(['message' => 'Contract is already hidden.'], 422);
        }

        // Determine the latest NON-hidden contract for this admin (by contract_number DESC)
        $user = $request->user();
        $query = Contract::where('is_hidden', false);

        // Regular admins can only hide their own; super_admin can hide any
        if ($user->role !== 'super_admin') {
            $query->where('admin_id', $user->id);
        }

        $latestContract = $query->orderByDesc('contract_number')->first();

        if (!$latestContract || $latestContract->id !== $contract->id) {
            return response()->json([
                'message' => 'Only the last created contract can be hidden.'
            ], 403);
        }

        $contract->update(['is_hidden' => true]);

        return response()->json([
            'message' => 'Contract hidden successfully. Its number will be reused for the next contract.',
            'contract' => $contract->load(['admin', 'client', 'listing', 'landContract', 'financeContract']),
        ]);
    }

    public function summary()
    {
        return response()->json($this->contractService->getSummary());
    }
}
