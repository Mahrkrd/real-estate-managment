<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class UploadController extends Controller
{
    /**
     * Upload a single image file and return its public URL.
     *
     * POST /api/upload   (multipart/form-data, field: "image")
     */
    public function store(Request $request)
    {
        $request->validate([
            'image' => 'required|file|mimes:jpeg,jpg,png,gif,webp|max:20480', // 20 MB
        ]);

        $file      = $request->file('image');
        $extension = $file->getClientOriginalExtension();
        $filename  = Str::uuid() . '.' . $extension;

        $path = $file->storeAs('listings', $filename, 'public');

        return response()->json([
            'url' => asset('storage/' . $path),
        ], 201);
    }

    /**
     * Delete an uploaded image by URL.
     *
     * DELETE /api/upload   { url: '...' }
     */
    public function destroy(Request $request)
    {
        $request->validate(['url' => 'required|string']);

        $diskUrl      = rtrim(url('storage'), '/');
        $relativePath = ltrim(Str::after($request->url, $diskUrl), '/');

        if ($relativePath && Storage::disk('public')->exists($relativePath)) {
            Storage::disk('public')->delete($relativePath);
        }

        return response()->json(['message' => 'Deleted']);
    }
}
