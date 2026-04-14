<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

/**
 * Validation for listing creation.
 * Applied BEFORE the controller processes the request.
 *
 * ⚠️  NOT INJECTED INTO CONTROLLER — ListingController performs camelCase→snake_case
 * field mapping BEFORE validation. FormRequests execute before the controller body,
 * so camelCase keys from the frontend would fail snake_case-only validation rules.
 * These rules serve as a REFERENCE and for future use once field mapping is standardized.
 */
class StoreListingRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'title' => 'nullable|string|max:500',
            'description' => 'nullable|string|max:5000',
            'price' => 'nullable|numeric|min:0',
            'area' => 'nullable|numeric|min:0',
            'city' => 'nullable|string|max:255',
            'country' => 'nullable|string|max:255',
            'district' => 'nullable|string|max:255',
            'full_address' => 'nullable|string|max:1000',
            'type' => 'nullable|string|max:100',
            'status' => 'nullable|string|in:Sale,Rent',
            'rooms' => 'nullable|integer|min:0',
            'bedrooms' => 'nullable|integer|min:0',
            'bathrooms' => 'nullable|integer|min:0',
            'floors' => 'nullable|integer|min:0',
            'year_built' => 'nullable|string|max:10',
            'facing' => 'nullable|string|max:50',
            'area_number' => 'nullable|string|max:100',
            'unit_number' => 'nullable|string|max:100',
            'owner_name' => 'nullable|string|max:255',
            'owner_phone' => 'nullable|string|max:50',
            'lat' => 'nullable|numeric|between:-90,90',
            'lng' => 'nullable|numeric|between:-180,180',
            'images' => 'nullable|array',
            'images.*' => 'nullable|string',
            'listing_status' => 'nullable|string|in:available,archived,rented',
            'owner_id' => 'nullable|integer|exists:owners,id',
            'building_id' => 'nullable|integer|exists:buildings,id',
            'parent_listing_id' => 'nullable|integer|exists:listings,id',
            'project_id' => 'nullable|integer|exists:projects,id',
            'listing_type_id' => 'nullable|integer|exists:listing_types,id',
        ];
    }

    public function messages(): array
    {
        return [
            'price.min' => 'Price cannot be negative.',
            'area.min' => 'Area cannot be negative.',
            'lat.between' => 'Latitude must be between -90 and 90.',
            'lng.between' => 'Longitude must be between -180 and 180.',
            'status.in' => 'Status must be Sale or Rent.',
        ];
    }
}
