<?php

namespace App\Http\Controllers;

use App\Models\LandContract;
use Illuminate\Http\Request;

class LandContractController extends Controller
{
    public function __construct()
    {
        $this->middleware('auth:sanctum');
    }

    public function index()
    {
        return LandContract::with('contract')->get();
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'contract_id' => 'required|exists:contracts,id|unique:land_contracts',
            'land_number' => 'nullable|string',
            'block_number' => 'nullable|string',
            'land_area' => 'nullable|numeric',
            'land_type' => 'nullable|string',
            'other_details' => 'nullable|string',
        ]);

        $landContract = LandContract::create($validated);

        return response()->json($landContract, 201);
    }

    public function show($id)
    {
        $landContract = LandContract::with('contract')->findOrFail($id);
        return response()->json($landContract);
    }

    public function update(Request $request, $id)
    {
        $landContract = LandContract::findOrFail($id);

        $validated = $request->validate([
            'land_number' => 'sometimes|nullable|string',
            'block_number' => 'sometimes|nullable|string',
            'land_area' => 'sometimes|nullable|numeric',
            'land_type' => 'sometimes|nullable|string',
            'other_details' => 'sometimes|nullable|string',
        ]);

        $landContract->update($validated);

        return response()->json($landContract);
    }

    public function destroy($id)
    {
        $landContract = LandContract::findOrFail($id);
        $landContract->delete();

        return response()->json(['message' => 'Land contract details deleted successfully']);
    }
}
