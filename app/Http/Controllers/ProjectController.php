<?php

namespace App\Http\Controllers;

use App\Models\Listing;
use App\Models\Project;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Validator;

class ProjectController extends Controller
{
    /**
     * GET /projects
     * List all projects with listings count.
     * Regular admins see their own + projects containing their listings.
     * Super admin sees all.
     */
    public function index(Request $request)
    {
        $user  = $request->user();
        $query = Project::with('admin')->withCount('listings')->orderByDesc('id');

        if ($user && $user->role !== 'super_admin') {
            $query->where(function ($q) use ($user) {
                $q->where('admin_id', $user->id)
                  ->orWhereHas('listings', function ($lq) use ($user) {
                      $lq->where('admin_id', $user->id);
                  });
            });
        }

        return response()->json($query->get());
    }

    /**
     * POST /projects
     */
    public function store(Request $request)
    {
        $data = $request->all();

        // camelCase → snake_case
        $mapping = [
            'developerName' => 'developer_name',
        ];
        foreach ($mapping as $camel => $snake) {
            if (isset($data[$camel]) && !isset($data[$snake])) {
                $data[$snake] = $data[$camel];
            }
        }

        $data['admin_id'] = $request->user()->id;

        $validator = Validator::make($data, [
            'name'           => 'required|string|max:255',
            'description'    => 'nullable|string',
            'lat'            => 'nullable|numeric',
            'lng'            => 'nullable|numeric',
            'images'         => 'nullable|array',
            'developer_name' => 'nullable|string|max:255',
            'city'           => 'nullable|string|max:255',
            'country'        => 'nullable|string|max:255',
            'status'         => 'nullable|string|in:active,completed',
        ]);

        if ($validator->fails()) {
            return response()->json(['message' => 'Validation error', 'errors' => $validator->errors()], 422);
        }

        try {
            $validated             = $validator->validated();
            $validated['admin_id'] = $data['admin_id'];
            $project               = Project::create($validated);
            $project->load('admin');
            $project->loadCount('listings');
            return response()->json($project, 201);
        } catch (\Exception $e) {
            Log::error('Project Creation Error: ' . $e->getMessage());
            return response()->json(['message' => 'Server error while saving project.'], 500);
        }
    }

    /**
     * GET /projects/{id}
     * Show a project with all its listings.
     */
    public function show($id)
    {
        $project = Project::with([
            'admin',
            'listings' => function ($q) {
                $q->where('listing_status', '!=', 'archived')
                  ->orderByDesc('id');
            },
        ])->findOrFail($id);

        return response()->json($project);
    }

    /**
     * PUT /projects/{id}
     */
    public function update(Request $request, $id)
    {
        $project = Project::findOrFail($id);
        $user    = $request->user();

        if ($user->role !== 'super_admin' && $project->admin_id !== $user->id) {
            return response()->json(['message' => 'Unauthorized.'], 403);
        }

        $data = $request->all();

        $mapping = ['developerName' => 'developer_name'];
        foreach ($mapping as $camel => $snake) {
            if (isset($data[$camel]) && !isset($data[$snake])) {
                $data[$snake] = $data[$camel];
            }
        }

        $validator = Validator::make($data, [
            'name'           => 'sometimes|required|string|max:255',
            'description'    => 'nullable|string',
            'lat'            => 'nullable|numeric',
            'lng'            => 'nullable|numeric',
            'images'         => 'nullable|array',
            'developer_name' => 'nullable|string|max:255',
            'city'           => 'nullable|string|max:255',
            'country'        => 'nullable|string|max:255',
            'status'         => 'nullable|string|in:active,completed',
        ]);

        if ($validator->fails()) {
            return response()->json(['message' => 'Validation error', 'errors' => $validator->errors()], 422);
        }

        $project->update($validator->validated());
        $project->load('admin');
        $project->loadCount('listings');

        return response()->json($project);
    }

    /**
     * DELETE /projects/{id}
     */
    public function destroy(Request $request, $id)
    {
        $project = Project::findOrFail($id);
        $user    = $request->user();

        if ($user->role !== 'super_admin' && $project->admin_id !== $user->id) {
            return response()->json(['message' => 'Unauthorized.'], 403);
        }

        // Detach listings (set project_id = null)
        $project->listings()->update(['project_id' => null]);
        $project->delete();

        return response()->json(['message' => 'Project deleted.']);
    }

    /**
     * POST /projects/{id}/listings/{listingId}
     * Assign an existing listing to a project.
     */
    public function assignListing(Request $request, $id, $listingId)
    {
        $project = Project::findOrFail($id);
        $listing = Listing::findOrFail($listingId);
        $user    = $request->user();

        if ($user->role !== 'super_admin' && $listing->admin_id !== $user->id) {
            return response()->json(['message' => 'Unauthorized.'], 403);
        }

        $listing->update(['project_id' => $project->id]);

        return response()->json(['message' => 'Listing assigned to project.', 'listing' => $listing]);
    }

    /**
     * DELETE /projects/{id}/listings/{listingId}
     * Remove a listing from a project.
     */
    public function removeListing(Request $request, $id, $listingId)
    {
        $listing = Listing::where('id', $listingId)->where('project_id', $id)->firstOrFail();
        $user    = $request->user();

        if ($user->role !== 'super_admin' && $listing->admin_id !== $user->id) {
            return response()->json(['message' => 'Unauthorized.'], 403);
        }

        $listing->update(['project_id' => null]);

        return response()->json(['message' => 'Listing removed from project.']);
    }
}
