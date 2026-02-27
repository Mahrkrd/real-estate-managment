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
        $this->middleware('auth:sanctum');
        $this->contractService = $contractService;
    }

    public function index()
    {
        return Contract::with('admin', 'client', 'listing', 'landContract', 'financeContract')->get();
    }

    public function store(Request $request)
    {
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
            'land_details' => 'required_if:contract_type,land|array',
            'finance_details' => 'required_if:contract_type,finance|array',
        ]);

        $validated['admin_id'] = Auth::id() ?? 1;

        $contract = $this->contractService->createContract($validated);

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
