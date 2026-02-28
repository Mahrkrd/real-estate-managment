<?php

namespace App\Http\Controllers;

use App\Models\Contract;
use App\Services\ContractService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class ContractController extends Controller
{
    protected $contractService;

    public function __construct(ContractService $contractService)
    {
        $this->contractService = $contractService;
    }

    public function index(Request $request)
    {
        return Contract::with('admin', 'client', 'listing', 'landContract', 'financeContract')
            ->latest()
            ->limit(500)
            ->get();
    }

    public function store(Request $request)
    {
        $data = $request->all();
        
        // Auto-generate contract number if not provided
        if (!isset($data['contract_number'])) {
            $year = date('Y');
            $count = (Contract::whereYear('contract_date', $year)->count()) + 1;
            $data['contract_number'] = $year . '-' . $count;
        }

        if (!isset($data['contract_date'])) {
            $data['contract_date'] = date('Y-m-d');
        }

        if (!isset($data['contract_type'])) {
            $data['contract_type'] = 'standard';
        }

        // Auto-create/find client if client_id is missing
        if (!isset($data['client_id']) && isset($data['buyer_phone'])) {
            $client = \App\Models\Client::firstOrCreate(
                ['phone' => $data['buyer_phone']],
                [
                    'name' => $data['buyer_name'] ?? 'Unknown Client',
                    'client_number' => ((int) \App\Models\Client::max('client_number')) + 1
                ]
            );
            $data['client_id'] = $client->id;
        }

        $validated = $request->validate([
            'client_id' => 'required|exists:clients,id',
            'listing_id' => 'nullable|exists:listings,id',
            'contract_number' => 'required|string|unique:contracts',
            'contract_date' => 'required|date',
            'sale_price' => 'required|numeric',
            'status' => 'sometimes|string',
            'contract_type' => 'required|string|in:standard,land,finance',
            'seller_name' => 'nullable|string',
            'seller_phone' => 'nullable|string',
            'buyer_name' => 'nullable|string',
            'buyer_phone' => 'nullable|string',
            'land_details' => 'nullable|array',
            'finance_details' => 'nullable|array',
        ]);

        $data['admin_id'] = Auth::id() ?? 1;

        $contract = $this->contractService->createContract($data);

        return response()->json($contract, 201);
    }

    public function show($id)
    {
        $contract = Contract::with('admin', 'client', 'listing', 'landContract', 'financeContract')->findOrFail($id);
        return response()->json($contract);
    }

    public function update(Request $request, $id)
    {
        $validated = $request->validate([
            'client_id' => 'sometimes|required|exists:clients,id',
            'listing_id' => 'sometimes|nullable|exists:listings,id',
            'contract_number' => 'sometimes|required|string|unique:contracts,contract_number,' . $id,
            'contract_date' => 'sometimes|required|date',
            'sale_price' => 'sometimes|required|numeric',
            'status' => 'sometimes|string',
            'contract_type' => 'sometimes|required|string|in:standard,land,finance',
            'seller_name' => 'sometimes|nullable|string',
            'seller_phone' => 'sometimes|nullable|string',
            'buyer_name' => 'sometimes|nullable|string',
            'buyer_phone' => 'sometimes|nullable|string',
            'land_details' => 'sometimes|nullable|array',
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

    public function summary()
    {
        return response()->json($this->contractService->getSummary());
    }
}
