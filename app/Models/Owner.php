<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

/**
 * Owner model.
 *
 * SNAPSHOT STRATEGY (decided Session 4):
 * Listings and Buildings store `owner_name` and `owner_phone` as POINT-IN-TIME SNAPSHOTS.
 * When an Owner's name or phone is updated here, those snapshots are NOT cascaded.
 * This is intentional:
 *   - Snapshots reflect the data at listing-creation time (historical accuracy).
 *   - `owner_id` FK is the authoritative source for current owner data.
 *   - Frontend should prefer the Owner relationship when displaying current info.
 */
class Owner extends Model
{
    use HasFactory;

    protected $fillable = [
        'admin_id',
        'name',
        'phone',
        'phone2',
        'default_phone',
        'email',
        'address',
        'notes',
        'type',
    ];

    public function admin()
    {
        return $this->belongsTo(Admin::class);
    }

    public function contracts()
    {
        return $this->hasMany(Contract::class);
    }

    public function buyerContracts()
    {
        return $this->hasMany(Contract::class, 'buyer_owner_id');
    }

    public function listings()
    {
        return $this->hasMany(Listing::class);
    }

    public function sellerListings()
    {
        return $this->hasMany(Listing::class, 'seller_owner_id');
    }

    public function projects()
    {
        return $this->belongsToMany(Project::class, 'project_owners')->withTimestamps();
    }

    // ─── Reusable Query Scopes ──────────────────────────────

    /**
     * Scope: only owners belonging to the given admin.
     * Super admins see all owners (pass null to skip).
     */
    public function scopeForAdmin($query, ?int $adminId)
    {
        if ($adminId !== null) {
            return $query->where('admin_id', $adminId);
        }
        return $query;
    }
}
