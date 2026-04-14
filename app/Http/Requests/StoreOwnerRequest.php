<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

/**
 * Validation for owner creation.
 * Applied BEFORE the controller processes the request.
 *
 * ⚠️  NOT INJECTED INTO CONTROLLER — OwnerController performs additional custom
 * validation logic (phone uniqueness checks, at least-one-phone constraint) that
 * cannot be fully expressed in FormRequest rules. Injection deferred until
 * custom validation logic is migrated to FormRequest's after() hook.
 */
class StoreOwnerRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'name' => 'required|string|max:255',
            'phone' => 'required|string|max:50',
            'phone2' => 'nullable|string|max:50',
            'default_phone' => 'nullable|string|max:50',
            'email' => 'nullable|email|max:255',
            'address' => 'nullable|string|max:1000',
            'notes' => 'nullable|string|max:2000',
            'type' => 'nullable|string|in:main,project',
        ];
    }

    public function messages(): array
    {
        return [
            'name.required' => 'Owner name is required.',
            'phone.required' => 'Owner phone number is required.',
            'email.email' => 'Please provide a valid email address.',
        ];
    }
}
