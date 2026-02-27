<?php

namespace App\Http\Controllers;

use App\Models\FinanceContract;
use Illuminate\Http\Request;

class FinanceContractController extends Controller
{
    public function __construct()
    {
        $this->middleware('auth:sanctum');
    }

    public function index()
    {
        return FinanceContract::with('contract')->get();
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'contract_id' => 'required|exists:contracts,id|unique:finance_contracts',
            'total_price' => 'required|numeric',
            'down_payment' => 'required|numeric',
            'remaining_balance' => 'required|numeric',
            'installment_count' => 'required|integer',
            'installment_amount' => 'required|numeric',
            'payment_frequency' => 'required|string',
            'payment_schedule' => 'nullable|array',
        ]);

        $financeContract = FinanceContract::create($validated);

        return response()->json($financeContract, 201);
    }

    public function show($id)
    {
        $financeContract = FinanceContract::with('contract')->findOrFail($id);
        return response()->json($financeContract);
    }

    public function update(Request $request, $id)
    {
        $financeContract = FinanceContract::findOrFail($id);

        $validated = $request->validate([
            'total_price' => 'sometimes|required|numeric',
            'down_payment' => 'sometimes|required|numeric',
            'remaining_balance' => 'sometimes|required|numeric',
            'installment_count' => 'sometimes|required|integer',
            'installment_amount' => 'sometimes|required|numeric',
            'payment_frequency' => 'sometimes|required|string',
            'payment_schedule' => 'sometimes|nullable|array',
        ]);

        $financeContract->update($validated);

        return response()->json($financeContract);
    }

    public function destroy($id)
    {
        $financeContract = FinanceContract::findOrFail($id);
        $financeContract->delete();

        return response()->json(['message' => 'Finance contract details deleted successfully']);
    }
}
