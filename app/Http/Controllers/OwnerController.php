<?php

namespace App\Http\Controllers;

use App\Models\Owner;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Schema;
use Illuminate\Validation\ValidationException;
use Illuminate\Database\Eloquent\ModelNotFoundException;

class OwnerController extends Controller
{
    public function index(Request $request)
    {
        try {
            // Guard: if owners table doesn't exist yet (migrations pending), return empty
            if (!\Illuminate\Support\Facades\Schema::hasTable('owners')) {
                return response()->json([
                    'data' => [], 'total' => 0, 'per_page' => 100,
                    'current_page' => 1, 'last_page' => 1,
                    'message' => 'Owners table not yet created — run: php artisan migrate'
                ]);
            }

            $user = $request->user();
            if (!$user) {
                return response()->json(['success' => false, 'message' => 'Unauthenticated'], 401);
            }
            $query = Owner::orderByDesc('id');

            if ($user->role !== 'super_admin') {
                $query->where('admin_id', $user->id);
            }

            if ($request->filled('search')) {
                $q = $request->search;
                $query->where(function ($sub) use ($q) {
                    $sub->where('name',  'like', "%{$q}%")
                        ->orWhere('phone', 'like', "%{$q}%")
                        ->orWhere('phone2', 'like', "%{$q}%");
                });
            }

            // Filter to owners linked to a specific project (via listings, seller_listings, or contracts)
            if ($request->filled('project_id')) {
                $projectId = $request->project_id;
                $query->where(function ($q) use ($projectId) {
                    $q->whereHas('listings', fn($lq) => $lq->where('project_id', $projectId))
                      ->orWhereHas('sellerListings', fn($lq) => $lq->where('project_id', $projectId))
                      ->orWhereHas('contracts', fn($cq) => $cq->whereHas('listing', fn($lq) => $lq->where('project_id', $projectId)))
                      ->orWhereHas('buyerContracts', fn($cq) => $cq->whereHas('listing', fn($lq) => $lq->where('project_id', $projectId)));
                });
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
        } catch (\Throwable $e) {
            Log::error('OwnerController@index: ' . $e->getMessage());
            return response()->json(['success' => false, 'message' => 'Failed to load owners'], 500);
        }
    }

    public function store(Request $request)
    {
        try {
            if (!Schema::hasTable('owners')) {
                return response()->json(['success' => false, 'message' => 'Owners table not yet created — run: php artisan migrate'], 503);
            }
            $data = $request->validate([
                'name'          => 'required|string|max:255',
                'phone'         => 'nullable|string|max:50',
                'phone2'        => 'nullable|string|max:50',
                'default_phone' => 'nullable|string|max:50',
                'email'         => 'nullable|email|max:255',
                'address'       => 'nullable|string',
                'notes'         => 'nullable|string',
            ]);

            // Check unique phone constraint
            $phones = array_filter([
                $data['phone'] ?? null,
                $data['phone2'] ?? null,
            ]);

            if (!empty($phones)) {
                $existing = Owner::where(function ($q) use ($phones) {
                    $q->whereIn('phone', $phones)
                      ->orWhereIn('phone2', $phones);
                })->first();

                if ($existing) {
                    return response()->json([
                        'success' => false,
                        'message' => 'An owner with this phone number already exists',
                        'errors'  => ['phone' => ['This phone number is already registered to: ' . $existing->name]],
                    ], 422);
                }
            }

            $user = $request->user();
            if (!$user) {
                return response()->json(['success' => false, 'message' => 'Unauthenticated'], 401);
            }
            $data['admin_id'] = $user->id;

            // If no default_phone set, use phone1 as default
            if (empty($data['default_phone'])) {
                $data['default_phone'] = $data['phone'] ?? null;
            }

            $owner = Owner::create($data);

            return response()->json(['success' => true, 'data' => $owner], 201);
        } catch (ValidationException $e) {
            return response()->json(['success' => false, 'message' => 'Validation failed', 'errors' => $e->errors()], 422);
        } catch (\Throwable $e) {
            Log::error('OwnerController@store: ' . $e->getMessage(), [
                'exception' => get_class($e),
                'file'      => $e->getFile(),
                'line'      => $e->getLine(),
            ]);
            return response()->json(['success' => false, 'message' => 'Failed to create owner: ' . $e->getMessage()], 500);
        }
    }

    public function show($id)
    {
        try {
            if (!Schema::hasTable('owners')) {
                return response()->json(['success' => false, 'message' => 'Owners table not yet created — run: php artisan migrate'], 503);
            }
            $user = request()->user();
            if (!$user) {
                return response()->json(['success' => false, 'message' => 'Unauthenticated'], 401);
            }
            $owner = Owner::with(['listings.project', 'contracts.listing.project', 'buyerContracts.listing.project'])->findOrFail($id);

            if ($user->role !== 'super_admin' && $owner->admin_id !== $user->id) {
                return response()->json(['success' => false, 'message' => 'Forbidden'], 403);
            }

            return response()->json(['success' => true, 'data' => $owner]);
        } catch (ModelNotFoundException $e) {
            return response()->json(['success' => false, 'message' => 'Owner not found'], 404);
        } catch (\Throwable $e) {
            Log::error('OwnerController@show: ' . $e->getMessage());
            return response()->json(['success' => false, 'message' => 'Failed to load owner'], 500);
        }
    }

    public function update(Request $request, $id)
    {
        try {
            if (!Schema::hasTable('owners')) {
                return response()->json(['success' => false, 'message' => 'Owners table not yet created — run: php artisan migrate'], 503);
            }
            $user = $request->user();
            if (!$user) {
                return response()->json(['success' => false, 'message' => 'Unauthenticated'], 401);
            }
            $owner = Owner::findOrFail($id);

            if ($user->role !== 'super_admin' && $owner->admin_id !== $user->id) {
                return response()->json(['success' => false, 'message' => 'Forbidden'], 403);
            }

            $data = $request->validate([
                'name'          => 'sometimes|required|string|max:255',
                'phone'         => 'nullable|string|max:50',
                'phone2'        => 'nullable|string|max:50',
                'default_phone' => 'nullable|string|max:50',
                'email'         => 'nullable|email|max:255',
                'address'       => 'nullable|string',
                'notes'         => 'nullable|string',
            ]);

            // Check unique phone constraint (exclude current owner)
            $phones = array_filter([
                $data['phone'] ?? null,
                $data['phone2'] ?? null,
            ]);

            if (!empty($phones)) {
                $existing = Owner::where('id', '!=', $id)
                    ->where(function ($q) use ($phones) {
                        $q->whereIn('phone', $phones)
                          ->orWhereIn('phone2', $phones);
                    })->first();

                if ($existing) {
                    return response()->json([
                        'success' => false,
                        'message' => 'An owner with this phone number already exists',
                        'errors'  => ['phone' => ['This phone number is already registered to: ' . $existing->name]],
                    ], 422);
                }
            }

            $owner->update($data);

            return response()->json(['success' => true, 'data' => $owner->fresh()]);
        } catch (ValidationException $e) {
            return response()->json(['success' => false, 'message' => 'Validation failed', 'errors' => $e->errors()], 422);
        } catch (ModelNotFoundException $e) {
            return response()->json(['success' => false, 'message' => 'Owner not found'], 404);
        } catch (\Throwable $e) {
            Log::error('OwnerController@update: ' . $e->getMessage(), [
                'exception' => get_class($e),
                'file'      => $e->getFile(),
                'line'      => $e->getLine(),
            ]);
            return response()->json(['success' => false, 'message' => 'Failed to update owner: ' . $e->getMessage()], 500);
        }
    }

    public function destroy($id)
    {
        try {
            if (!Schema::hasTable('owners')) {
                return response()->json(['success' => false, 'message' => 'Owners table not yet created — run: php artisan migrate'], 503);
            }
            $user = request()->user();
            if (!$user) {
                return response()->json(['success' => false, 'message' => 'Unauthenticated'], 401);
            }
            $owner = Owner::findOrFail($id);

            if ($user->role !== 'super_admin' && $owner->admin_id !== $user->id) {
                return response()->json(['success' => false, 'message' => 'Forbidden'], 403);
            }

            $owner->delete();

            return response()->json(['success' => true, 'message' => 'Owner deleted']);
        } catch (ModelNotFoundException $e) {
            return response()->json(['success' => false, 'message' => 'Owner not found'], 404);
        } catch (\Throwable $e) {
            Log::error('OwnerController@destroy: ' . $e->getMessage(), [
                'exception' => get_class($e),
                'file'      => $e->getFile(),
                'line'      => $e->getLine(),
            ]);
            return response()->json(['success' => false, 'message' => 'Failed to delete owner: ' . $e->getMessage()], 500);
        }
    }
}