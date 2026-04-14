<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

/**
 * Validation for building creation.
 * Applied BEFORE the controller processes the request.
 *
 * ⚠️  NOT INJECTED INTO CONTROLLER — BuildingController (and ProjectController's
 * storeBuilding) perform camelCase→snake_case field mapping BEFORE validation.
 * FormRequests execute before the controller body, so camelCase keys from the
 * frontend would fail against these snake_case-only rules.
 */
class StoreBuildingRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'name' => 'required|string|max:255',
            'owner_name' => 'nullable|string|max:255',
            'owner_phone' => 'nullable|string|max:50',
            'description' => 'nullable|string|max:5000',
            'city' => 'nullable|string|max:255',
            'country' => 'nullable|string|max:255',
            'district' => 'nullable|string|max:255',
            'full_address' => 'nullable|string|max:1000',
            'area_number' => 'nullable|string|max:100',
            'total_floors' => 'nullable|integer|min:0',
            'year_built' => 'nullable|string|max:10',
            'lat' => 'nullable|numeric|between:-90,90',
            'lng' => 'nullable|numeric|between:-180,180',
            'images' => 'nullable|array',
            'images.*' => 'nullable|string',
            'status' => 'nullable|string|max:50',
            'priority' => 'nullable|integer|min:0',
            'project_id' => 'nullable|integer|exists:projects,id',
        ];
    }

    public function messages(): array
    {
        return [
            'name.required' => 'Building name is required.',
            'lat.between' => 'Latitude must be between -90 and 90.',
            'lng.between' => 'Longitude must be between -180 and 180.',
        ];
    }
}
