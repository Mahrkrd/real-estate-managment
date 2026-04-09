<?php

namespace App\Http\Controllers;

use App\Models\FinanceContract;
use Illuminate\Http\Request;

class FinanceContractController extends Controller
{

    public function index()
    {
        return FinanceContract::with('contract')->orderByDesc('id')->get();
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'contract_id' => 'required|exists:contracts,id|unique:finance_contracts',
            'total_price' => 'required|numeric|min:0',
            'down_payment' => 'required|numeric|min:0',
            'remaining_balance' => 'required|numeric|min:0',
            'installment_count' => 'required|integer|min:0',
            'installment_amount' => 'required|numeric|min:0',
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
            'total_price' => 'sometimes|required|numeric|min:0',
            'down_payment' => 'sometimes|required|numeric|min:0',
            'remaining_balance' => 'sometimes|required|numeric|min:0',
            'installment_count' => 'sometimes|required|integer|min:0',
            'installment_amount' => 'sometimes|required|numeric|min:0',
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
