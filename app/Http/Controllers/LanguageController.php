<?php

namespace App\Http\Controllers;

use App\Models\Language;
use Illuminate\Http\Request;

class LanguageController extends Controller
{
    public function __construct()
    {
        $this->middleware('auth:sanctum');
    }

    public function index()
    {
        return Language::all();
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'code' => 'required|string|unique:languages',
            'is_active' => 'boolean',
            'is_default' => 'boolean',
            'direction' => 'sometimes|string|in:ltr,rtl',
            'translations' => 'nullable|array',
        ]);

        if (isset($validated['is_default']) && $validated['is_default']) {
            Language::where('is_default', true)->update(['is_default' => false]);
        }

        $language = Language::create($validated);

        return response()->json($language, 201);
    }

    public function show($id)
    {
        $language = Language::findOrFail($id);
        return response()->json($language);
    }

    public function update(Request $request, $id)
    {
        $language = Language::findOrFail($id);

        $validated = $request->validate([
            'name' => 'sometimes|required|string|max:255',
            'code' => 'sometimes|required|string|unique:languages,code,' . $language->id,
            'is_active' => 'sometimes|boolean',
            'is_default' => 'sometimes|boolean',
            'direction' => 'sometimes|string|in:ltr,rtl',
            'translations' => 'sometimes|nullable|array',
        ]);

        if (isset($validated['is_default']) && $validated['is_default']) {
            Language::where('is_default', true)->update(['is_default' => false]);
        }

        $language->update($validated);

        return response()->json($language);
    }

    public function destroy($id)
    {
        $language = Language::findOrFail($id);
        if ($language->is_default) {
            return response()->json(['message' => 'Cannot delete default language'], 400);
        }
        $language->delete();

        return response()->json(['message' => 'Language deleted successfully']);
    }
}
