<?php

namespace App\Http\Controllers;

use App\Models\Client;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class ClientController extends Controller
{

    public function index(Request $request)
    {
        return Client::latest()->limit(500)->get();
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
