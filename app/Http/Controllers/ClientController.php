<?php

namespace App\Http\Controllers;

use App\Models\Client;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class ClientController extends Controller
{

    public function index(Request $request)
    {
        \Illuminate\Support\Facades\DB::statement('SET SESSION sort_buffer_size = 67108864');
        $query = Client::orderByDesc('id');

        // Project-scoped: only clients who have contracts linked to this project's listings
        if ($request->filled('project_id')) {
            $projectId = $request->get('project_id');
            $query->whereHas('contracts', function ($cq) use ($projectId) {
                $cq->whereHas('listing', function ($lq) use ($projectId) {
                    $lq->where('project_id', $projectId);
                });
            });
        }

        if ($request->filled('search')) {
            $q = $request->search;
            $query->where(function ($sub) use ($q) {
                $sub->where('name',  'like', "%{$q}%")
                    ->orWhere('phone', 'like', "%{$q}%");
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
    }

    public function store(Request $request)
    {
        $data = $request->all();
        
        // Auto-generate client number if not provided
        if (!isset($data['client_number'])) {
            $data['client_number'] = (Client::max('client_number') ?? 0) + 1;
        }

        $validated = $request->validate([
            'client_number' => 'required|numeric|unique:clients',
            'name' => 'required|string|max:255',
            'phone' => 'required|string|unique:clients',
            'address' => 'nullable|string',
            'notes' => 'nullable|string',
            'purchases' => 'nullable|array',
        ]);

        $client = Client::create($data);

        return response()->json($client, 201);
    }

    public function show($id)
    {
        $client = Client::with('contracts')->findOrFail($id);
        return response()->json($client);
    }

    public function update(Request $request, $id)
    {
        $client = Client::findOrFail($id);

        $validated = $request->validate([
            'client_number' => ['sometimes', 'required', 'numeric', Rule::unique('clients')->ignore($client->id)],
            'name' => 'sometimes|required|string|max:255',
            'phone' => ['sometimes', 'required', 'string', Rule::unique('clients')->ignore($client->id)],
            'address' => 'sometimes|nullable|string',
            'notes' => 'sometimes|nullable|string',
            'purchases' => 'nullable|array',
        ]);

        $client->update($validated);

        return response()->json($client);
    }

    public function destroy($id)
    {
        $client = Client::findOrFail($id);
        $client->delete();

        return response()->json(['message' => 'Client deleted successfully']);
    }
}
