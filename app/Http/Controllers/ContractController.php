<?php

namespace App\Http\Controllers;

use App\Models\Contract;
use App\Services\ContractService;
use App\Services\Managers\ContractManagerService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Schema;
use Illuminate\Validation\Rule;

class ContractController extends Controller
{
    protected $contractService;
    protected $managerService;

    public function __construct(ContractService $contractService, ContractManagerService $managerService)
    {
        $this->contractService = $contractService;
        $this->managerService = $managerService;
    }

    public function index(Request $request)
    {
        try {
            if (DB::getDriverName() === 'mysql') {
                DB::statement('SET SESSION sort_buffer_size = 67108864');
            }

            $user  = $request->user();
            $query = Contract::with(['admin', 'listing.owner', 'listing.project', 'landContract', 'financeContract', 'rentContract']);

            // Regular admins only see their own contracts
            // Super admin sees all contracts
            // When owner_id is provided (owner profile page), regular admins still only see their own
            if ($user && $user->role !== 'super_admin') {
                $query->forAdmin($user->id);
            }

            // Filtering
            if ($request->filled('search')) {
                $search = $request->get('search');
                $query->where(function($q) use ($search) {
                    $q->where('contract_number', 'LIKE', "%{$search}%")
                      ->orWhere('seller_name', 'LIKE', "%{$search}%")
                      ->orWhere('seller_phone', 'LIKE', "%{$search}%")
                      ->orWhere('buyer_name', 'LIKE', "%{$search}%")
                      ->orWhere('buyer_phone', 'LIKE', "%{$search}%")
                      ->orWhereHas('listing', function($lq) use ($search) {
                          $lq->where('title', 'LIKE', "%{$search}%")
                             ->orWhere('type', 'LIKE', "%{$search}%");
                      });
                });
            }

            if ($request->filled('date')) {
                $query->whereDate('contract_date', $request->get('date'));
            }

            if ($request->filled('type')) {
                $type = $request->get('type');
                if ($type === 'rent') {
                    $query->where('contract_type', 'rent');
                } elseif ($type === 'sold') {
                    $query->where('contract_type', '!=', 'rent');
                }
            }

            // Default to hiding cancelled contracts unless requested
            if (!$request->boolean('include_cancelled', false)) {
                $query->where('status', '!=', 'cancelled');
            }

            // Filter by owner_id (seller or buyer) — also matches by name+phone
            // so contracts created before the owner system still appear.
            if ($request->filled('owner_id')) {
                $ownerId = $request->get('owner_id');
                $ownerRecord = null;
                try {
                    $ownerRecord = \App\Models\Owner::find($ownerId);
                } catch (\Exception $e) {
                    // owners table may not exist yet
                }
                $hasOwnerCol = Schema::hasColumn('contracts', 'owner_id');

                $query->where(function ($q) use ($ownerId, $ownerRecord, $hasOwnerCol) {
                    $hasAny = false;
                    // Match by FK columns (if they exist)
                    if ($hasOwnerCol) {
                        $q->where('owner_id', $ownerId)
                          ->orWhere('buyer_owner_id', $ownerId);
                        $hasAny = true;
                    }
                    // Also match by name + phone on seller or buyer fields
                    if ($ownerRecord) {
                        $phones = array_values(array_unique(array_filter([
                            $ownerRecord->phone, $ownerRecord->phone2, $ownerRecord->default_phone
                        ])));
                        if (!empty($phones)) {
                            $q->orWhere(function ($sub) use ($ownerRecord, $phones) {
                                $sub->where('seller_name', $ownerRecord->name)
                                    ->whereIn('seller_phone', $phones);
                            });
                            $q->orWhere(function ($sub) use ($ownerRecord, $phones) {
                                $sub->where('buyer_name', $ownerRecord->name)
                                    ->whereIn('buyer_phone', $phones);
                            });
                            $hasAny = true;
                        }
                    }
                    // If no filter was applied, force empty result
                    if (!$hasAny) {
                        $q->whereRaw('1 = 0');
                    }
                });
            }

            // Project filter: when project_id is provided, scope to that project only.
            // Otherwise return ALL contracts (both project and non-project).
            if ($request->filled('project_id')) {
                $query->whereHas('listing', function($q) use ($request) {
                    $q->where('project_id', $request->get('project_id'));
                });
            }

            // Sorting
            $sortBy    = $request->get('sort_by', 'id');
            $sortOrder = $request->get('sort_order', 'desc');
            
            $sortMap = [
                'date'   => 'contract_date',
                'seller' => 'seller_name',
                'id'     => 'id'
            ];
            
            $dbSortBy = $sortMap[$sortBy] ?? 'id';
            $query->orderBy($dbSortBy, $sortOrder === 'asc' ? 'asc' : 'desc');

            $requestPerPage = (int) $request->get('per_page', -1);

            if ($requestPerPage === -1) {
                $allItems = $query->get();
                $paginated = new \Illuminate\Pagination\LengthAwarePaginator($allItems, $allItems->count(), max($allItems->count(), 1), 1);
            } else {
                $paginated = $query->paginate($requestPerPage);
            }

            return response()->json([
                'data'         => $paginated->items(),
                'total'        => $paginated->total(),
                'per_page'     => $paginated->perPage(),
                'current_page' => $paginated->currentPage(),
                'last_page'    => $paginated->lastPage(),
            ]);

        } catch (\Exception $e) {
            Log::error('ContractController@index Error: ' . $e->getMessage(), [
                'file'  => $e->getFile(),
                'line'  => $e->getLine(),
            ]);
            return response()->json([
                'error'   => 'Failed to fetch contracts',
                'message' => config('app.debug') ? $e->getMessage() : 'Internal server error',
                'data'    => [],
                'total'   => 0,
            ], 500);
        }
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

        // ALWAYS generate contract number on the backend — NEVER trust the frontend value.
        // The frontend may pre-generate an incorrect number based on stale/global data.
        // Each admin has their own independent sequence starting from 1.
        //   Admin Ahmad:    CNT-2026-00001, CNT-2026-00002, ...
        //   Admin Mohammed: CNT-2026-00001, CNT-2026-00002, ...  (independent of Ahmad)
        $adminId = $request->user()->id;
        {
            $maxAttempts = 3;
            $attempt = 0;
            $contractNumber = null;

            while ($attempt < $maxAttempts) {
                $year = date('Y');
                $prefix = "CNT-{$year}-";

                // Get the highest sequence number for THIS ADMIN only.
                // Include ALL contracts (cancelled/hidden) so their numbers are never reused.
                // Cross-DB: extract sequence in PHP instead of MySQL SUBSTRING_INDEX
                $maxSeq = Contract::where('admin_id', $adminId)
                    ->where('contract_number', 'like', "{$prefix}%")
                    ->pluck('contract_number')
                    ->map(fn(string $num) => (int) substr($num, strlen($prefix)))
                    ->max();

                $nextSeq = ($maxSeq ?? 0) + 1;

                $contractNumber = $prefix . str_pad($nextSeq, 5, '0', STR_PAD_LEFT);

                // Verify it doesn't already exist for THIS admin
                $exists = Contract::where('contract_number', $contractNumber)
                    ->where('admin_id', $adminId)
                    ->exists();
                if (!$exists) {
                    break;
                }

                $attempt++;
            }

            if (!$contractNumber) {
                return response()->json([
                    'message' => 'Unable to generate unique contract number',
                    'errors' => ['contract_number' => ['Failed to generate a unique contract number after 3 attempts']]
                ], 422);
            }

            $data['contract_number'] = $contractNumber;
        }

        // Always sync the final contract number into embedded details JSON.
        // The frontend may have pre-generated a stale/wrong number — the backend number is authoritative.
        if (!empty($data['land_details']) && is_array($data['land_details'])) {
            $data['land_details']['contractNumber'] = $data['contract_number'];
        }
        if (!empty($data['rent_details']) && is_array($data['rent_details'])) {
            $data['rent_details']['contractNumber'] = $data['contract_number'];
        }

        if (empty($data['contract_date'])) {
            $data['contract_date'] = date('Y-m-d');
        }

        // Normalize contract_type — frontend may send 'sale' or 'standard'
        if (empty($data['contract_type'])) {
            $data['contract_type'] = 'standard';
        }
        if (!in_array($data['contract_type'], ['standard', 'land', 'finance', 'rent'])) {
            $data['contract_type'] = 'standard';
        }

        // Validate listing rule matches contract type
        if (!empty($data['listing_id'])) {
            $listing = \App\Models\Listing::find($data['listing_id']);
            if ($listing) {
                // Rent listings can ONLY create rent contracts
                if ($listing->status === 'Rent' && $data['contract_type'] !== 'rent') {
                    return response()->json([
                        'message' => 'Rent listings can only create rent contracts.',
                        'errors' => ['contract_type' => ['This listing is for rent. Only rent contracts are allowed.']]
                    ], 422);
                }
                // Sale listings cannot create rent contracts
                if ($listing->status === 'Sale' && $data['contract_type'] === 'rent') {
                    return response()->json([
                        'message' => 'Sale listings cannot create rent contracts.',
                        'errors' => ['contract_type' => ['This listing is for sale. Rent contracts are not allowed.']]
                    ], 422);
                }
            }
        }

        // Also ensure sale_price has a value
        if (empty($data['sale_price'])) {
            $data['sale_price'] = $data['paid_amount'] ?? $data['amount'] ?? $data['totalAmount'] ?? 0;
        }

        // Validate using $data (not $request) so our auto-set fields are included
        // contract_number uniqueness is scoped to admin_id (per-admin isolation)
        $validator = \Illuminate\Support\Facades\Validator::make($data, [
            'listing_id'      => 'nullable|exists:listings,id',
            'contract_number' => ['required', 'string', Rule::unique('contracts', 'contract_number')->where('admin_id', $adminId)],
            'contract_date'   => 'required|date',
            'sale_price'      => 'required|numeric|min:0',
            'status'          => 'sometimes|string',
            'language'        => 'sometimes|string|max:20',
            'contract_type'   => 'required|string|in:standard,land,finance,rent',
            'seller_name'     => 'nullable|string|max:255',
            'seller_phone'    => 'nullable|string|max:50',
            'buyer_name'      => 'nullable|string|max:255',
            'buyer_phone'     => 'nullable|string|max:50',
            'land_details'    => 'nullable|array',
            'finance_details' => 'nullable|array',
            'rent_details'    => 'nullable|array',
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
                        // Generate fresh contract number on each retry attempt (per-admin)
                        if ($attempts > 0) {
                            $year = date('Y');
                            
                            // Use FOR UPDATE lock scoped to THIS admin's contracts
                            $lastContract = Contract::where('contract_number', 'LIKE', "CNT-{$year}-%")
                                ->where('admin_id', $data['admin_id'])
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
            
            // Auto-link contract owners to the listing's project
            $loadedContract = $contract->load(['admin', 'listing', 'landContract', 'financeContract', 'rentContract']);
            if ($loadedContract->listing && $loadedContract->listing->project_id) {
                $projectId = $loadedContract->listing->project_id;
                if ($loadedContract->owner_id) {
                    /** @var \App\Models\Owner|null $sellerOwner */
                    $sellerOwner = \App\Models\Owner::find($loadedContract->owner_id);
                    if ($sellerOwner) {
                        $sellerOwner->projects()->syncWithoutDetaching([$projectId]);
                    }
                }
                if ($loadedContract->buyer_owner_id) {
                    /** @var \App\Models\Owner|null $buyerOwner */
                    $buyerOwner = \App\Models\Owner::find($loadedContract->buyer_owner_id);
                    if ($buyerOwner) {
                        $buyerOwner->projects()->syncWithoutDetaching([$projectId]);
                    }
                }
            }
            
            // Activity logging via manager service (non-blocking)
            try {
                $this->managerService->logCreated($adminId, $loadedContract);
            } catch (\Throwable $logError) {
                // Logging failure must never affect the response
            }

            return response()->json($loadedContract, 201);
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::error('Contract Creation Error: ' . $e->getMessage());
            return response()->json(['message' => 'Server error: ' . $e->getMessage()], 500);
        }
    }

    public function show($id)
    {
        $contract = Contract::with(['admin', 'listing.owner', 'listing.project', 'landContract', 'financeContract', 'rentContract'])->findOrFail($id);
        return response()->json($contract);
    }

    public function update(Request $request, $id)
    {
        $validated = $request->validate([
            'listing_id'      => 'sometimes|nullable|exists:listings,id',
            'contract_number' => ['sometimes', 'required', 'string', Rule::unique('contracts', 'contract_number')->where('admin_id', $request->user()->id)->ignore($id)],
            'contract_date'   => 'sometimes|required|date',
            'sale_price'      => 'sometimes|required|numeric',
            'status'          => 'sometimes|string',
            'language'        => 'sometimes|string',
            'contract_type'   => 'sometimes|required|string|in:standard,land,finance,rent',
            'seller_name'     => 'sometimes|nullable|string',
            'seller_phone'    => 'sometimes|nullable|string',
            'buyer_name'      => 'sometimes|nullable|string',
            'buyer_phone'     => 'sometimes|nullable|string',
            // Allow finance_details for any contract type (Step 2 attaches to Step 1 standard contract)
            'land_details'    => 'sometimes|nullable|array',
            'finance_details' => 'sometimes|nullable|array',
            'rent_details'    => 'sometimes|nullable|array',
        ]);

        try {
            $contract = $this->contractService->updateContract($id, $validated);

            // Activity logging via manager service
            try {
                $this->managerService->logUpdated($request->user()->id, $contract);
            } catch (\Throwable $logError) {
                // Non-blocking
            }

            return response()->json($contract);
        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json(['success' => false, 'message' => 'Contract not found'], 404);
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::error('Contract Update Error: ' . $e->getMessage());
            return response()->json(['success' => false, 'message' => 'Failed to update contract'], 500);
        }
    }

    public function destroy($id)
    {
        $contract = Contract::findOrFail($id);
        $user = request()->user();

        // Only regular admins can delete contracts (not super_admin)
        if ($user->role === 'super_admin') {
            return response()->json([
                'message' => 'Super admins cannot delete contracts. Only regular admins can.'
            ], 403);
        }

        // Admin can only delete their own contracts
        if ($contract->admin_id !== $user->id) {
            return response()->json([
                'message' => 'You can only delete your own contracts.'
            ], 403);
        }

        // Only allow deleting the admin's LAST contract (highest contract_number)
        $latestContract = Contract::where('admin_id', $user->id)
            ->where('is_hidden', false)
            ->orderByDesc('contract_number')
            ->first();

        if (!$latestContract || $latestContract->id !== $contract->id) {
            return response()->json([
                'message' => 'You can only delete your last created contract.'
            ], 403);
        }

        // ── Restore listing if this was its only/last active contract ──────────
        $listingRestored = false;
        $listingId = $contract->listing_id;

        if ($listingId) {
            // Count OTHER non-hidden contracts for this listing (before we delete this one)
            $otherContractsCount = Contract::where('listing_id', $listingId)
                ->where('id', '!=', $contract->id)
                ->where('is_hidden', false)
                ->count();

            // Only restore if no other contracts exist for this listing
            if ($otherContractsCount === 0) {
                /** @var \App\Models\Listing|null $listing */
                $listing = \App\Models\Listing::find($listingId);
                if ($listing && in_array($listing->listing_status, ['archived', 'rented'])) {
                    $listing->update(['listing_status' => 'available']);
                    $listingRestored = true;

                    // ──────────────────────────────────────────────
                    // BUILDING APARTMENT STATUS SYNCRONIZATION
                    // ──────────────────────────────────────────────
                    if ($listing->parent_listing_id) {
                        /** @var \App\Models\Listing|null $parent */
                        $parent = \App\Models\Listing::find($listing->parent_listing_id);
                        if ($parent && in_array($parent->listing_status, ['archived', 'rented'])) {
                            // Since at least one apartment is now available, the building must be available
                            $parent->update(['listing_status' => 'available']);
                        }
                    }
                }
            }
        }
        // ─────────────────────────────────────────────────────────────────────

        // Instead of physical deletion, we cancel and hide it to store it in the archive
        $contract->update([
            'status' => 'cancelled',
            'is_hidden' => true
        ]);

        // Activity logging via manager service
        try {
            $this->managerService->deleteContract($user->id, $contract->id);
        } catch (\Throwable $logError) {
            // Non-blocking
        }

        return response()->json([
            'message'          => $listingRestored
                ? 'Contract cancelled. Listing restored to available.'
                : 'Contract cancelled successfully.',
            'listing_restored' => $listingRestored,
        ]);
    }

    /**
     * Hide contract (soft-delete) — mark as hidden so number can be reused
     * Any contract can be hidden now (no restriction to last contract only)
     */
    public function hide(Request $request, $id)
    {
        $contract = Contract::findOrFail($id);

        if ($contract->is_hidden) {
            return response()->json(['message' => 'Contract is already hidden.'], 422);
        }

        // Mark contract as hidden
        $contract->update(['is_hidden' => true]);

        // Activity logging via manager service
        try {
            $this->managerService->hideContract($request->user()->id, $contract->id);
        } catch (\Throwable $logError) {
            // Non-blocking
        }

        return response()->json([
            'message' => 'Contract hidden successfully. Its number will be reused for the next contract.',
            'contract' => $contract->load(['admin', 'listing', 'landContract', 'financeContract', 'rentContract']),
        ]);
    }

    public function summary()
    {
        return response()->json($this->contractService->getSummary());
    }

    /**
     * Return the next contract number that will be assigned to the calling admin.
     * This is read-only — it does NOT reserve or consume the number.
     * The frontend uses this to display an accurate preview in the contract paper.
     */
    public function nextNumber(Request $request)
    {
        $adminId = $request->user()->id;
        $year    = date('Y');
        $prefix  = "CNT-{$year}-";

        // Cross-DB: fetch matching contract numbers and extract max sequence in PHP
        $maxSeq = \App\Models\Contract::where('admin_id', $adminId)
            ->where('contract_number', 'like', "{$prefix}%")
            ->pluck('contract_number')
            ->map(fn(string $num) => (int) substr($num, strlen($prefix)))
            ->max();

        $nextSeq = ($maxSeq ?? 0) + 1;

        $nextNumber = $prefix . str_pad($nextSeq, 5, '0', STR_PAD_LEFT);

        return response()->json(['next_number' => $nextNumber]);
    }
}
