<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

/**
 * Validation for contract creation.
 * Applied BEFORE the controller processes the request.
 * Does NOT modify controller internals.
 *
 * NOTE: This FormRequest includes BOTH camelCase and snake_case rule variants,
 * making it the closest to being injectable. However, the ContractController also
 * performs complex logic (phone uniqueness for owner auto-creation, contract type
 * sub-model creation) that depends on the full $request->all() data AFTER mapping.
 * Injection deferred until controller validation flow is refactored.
 */
class StoreContractRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true; // Auth handled by middleware
    }

    public function rules(): array
    {
        return [
            'listing_id' => 'nullable|integer|exists:listings,id',
            'contract_date' => 'nullable|date',
            'sale_price' => 'nullable|numeric|min:0',
            'salePrice' => 'nullable|numeric|min:0',
            'contract_type' => 'nullable|string|in:standard,land,finance,rent',
            'contractType' => 'nullable|string|in:standard,land,finance,rent',
            'seller_name' => 'nullable|string|max:255',
            'sellerName' => 'nullable|string|max:255',
            'seller_phone' => 'nullable|string|max:50',
            'sellerPhone' => 'nullable|string|max:50',
            'buyer_name' => 'nullable|string|max:255',
            'buyerName' => 'nullable|string|max:255',
            'buyer_phone' => 'nullable|string|max:50',
            'buyerPhone' => 'nullable|string|max:50',
            'language' => 'nullable|string|max:20',
            'contractLang' => 'nullable|string|max:20',
            'land_details' => 'nullable|array',
            'finance_details' => 'nullable|array',
            'rent_details' => 'nullable|array',
            'owner_id' => 'nullable|integer|exists:owners,id',
            'buyer_owner_id' => 'nullable|integer|exists:owners,id',
        ];
    }

    public function messages(): array
    {
        return [
            'listing_id.exists' => 'The selected listing does not exist.',
            'sale_price.min' => 'Sale price cannot be negative.',
            'contract_type.in' => 'Contract type must be one of: standard, land, finance, rent.',
        ];
    }
}
