<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

/**
 * Building model.
 *
 * DUPLICATE DATA NOTE:
 * The `owner_name` and `owner_phone` columns are DENORMALIZED copies of owner info.
 * SNAPSHOT STRATEGY (decided Session 4):
 * These fields are NEVER updated when the Owner record is edited.
 * `owner_id` FK is the single source of truth. Snapshots are frozen at creation time.
 * Buildings do not have a direct `owner_id` FK; ownership is inferred through the
 * project→owners pivot or through individual listing→owner relationships.
 * These fields exist for quick display in building cards without relationship traversal.
 */
class Building extends Model
{
    use HasFactory;

    protected $fillable = [
        'admin_id',
        'project_id',
        'name',
        'owner_name',
        'owner_phone',
        'description',
        'city',
        'country',
        'district',
        'full_address',
        'area_number',
        'total_floors',
        'year_built',
        'lat',
        'lng',
        'images',
        'status',
        'priority',
    ];

    protected $casts = [
        'images'   => 'array',
        'lat'      => 'double',
        'lng'      => 'double',
        'priority' => 'integer',
    ];

    public function admin()
    {
        return $this->belongsTo(Admin::class);
    }

    public function project()
    {
        return $this->belongsTo(Project::class);
    }

    public function listings()
    {
        return $this->hasMany(Listing::class);
    }

    public function salesHistory()
    {
        return $this->hasMany(BuildingSalesHistory::class);
    }

    // ─── Reusable Query Scopes ──────────────────────────────

    /**
     * Scope: only buildings belonging to the given admin.
     * Super admins see all buildings (pass null to skip).
     */
    public function scopeForAdmin($query, ?int $adminId)
    {
        if ($adminId !== null) {
            return $query->where('admin_id', $adminId);
        }
        return $query;
    }

    /**
     * Scope: buildings within a specific project.
     */
    public function scopeForProject($query, int $projectId)
    {
        return $query->where('project_id', $projectId);
    }
}
