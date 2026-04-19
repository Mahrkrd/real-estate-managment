<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

/**
 * Listing model.
 *
 * DUPLICATE DATA NOTE:
 * The `owner_name` and `owner_phone` columns are DENORMALIZED copies of owner info.
 * The canonical owner data lives in the `owners` table via the `owner_id` FK.
 * These denormalized fields exist for:
 *   1. Legacy support — pre-owner-system listings stored names inline.
 *   2. Display performance — avoids JOINs in listing cards/exports.
 *   3. Quick-entry UX — allows inline owner data before a formal Owner record exists.
 * When `owner_id` is set, prefer the Owner relationship for authoritative data.
 *
 * SNAPSHOT STRATEGY (decided Session 4):
 * These snapshot fields are NEVER updated when the Owner record is edited.
 * `owner_id` FK is the single source of truth for current owner info.
 * Snapshots are frozen at listing-creation time for historical accuracy.
 */
class Listing extends Model
{
    use HasFactory;

    protected $fillable = [
        'admin_id',
        'owner_id',
        'seller_owner_id',
        'building_id',
        'parent_listing_id',
        'project_id',
        'listing_type_id',
        'title',
        'description',
        'price',
        'area',
        'city',
        'country',
        'district',
        'full_address',
        'type',
        'status',
        'rooms',
        'bedrooms',
        'bathrooms',
        'floors',
        'year_built',
        'facing',
        'area_number',
        'owner_name',
        'owner_phone',
        'unit_number',
        'balcony',
        'furnished',
        'lat',
        'lng',
        'images',
        'listing_status',
    ];

    protected $casts = [
        'images' => 'array',
        'price' => 'decimal:2',
        'area' => 'decimal:2',
        'lat' => 'double',
        'lng' => 'double',
        'balcony' => 'boolean',
        'furnished' => 'boolean',
    ];

    public function admin()
    {
        return $this->belongsTo(Admin::class);
    }

    public function owner()
    {
        return $this->belongsTo(Owner::class);
    }

    public function sellerOwner()
    {
        return $this->belongsTo(Owner::class, 'seller_owner_id');
    }

    public function building()
    {
        return $this->belongsTo(Building::class);
    }

    public function project()
    {
        return $this->belongsTo(Project::class);
    }

    public function listingType()
    {
        return $this->belongsTo(ListingType::class);
    }

    // Parent building listing (for apartments)
    public function parentListing()
    {
        return $this->belongsTo(Listing::class, 'parent_listing_id');
    }

    // Child apartment listings (for buildings)
    public function apartmentListings()
    {
        return $this->hasMany(Listing::class, 'parent_listing_id');
    }

    public function contracts()
    {
        return $this->hasMany(Contract::class);
    }

    public function salesHistory()
    {
        return $this->hasMany(ListingSalesHistory::class);
    }

    public function favorites()
    {
        return $this->hasMany(Favorite::class);
    }

    // ─── Reusable Query Scopes ──────────────────────────────

    /**
     * Scope: only listings belonging to the given admin.
     * Super admins see all listings (pass null to skip).
     */
    public function scopeForAdmin($query, ?int $adminId)
    {
        if ($adminId !== null) {
            return $query->where('admin_id', $adminId);
        }
        return $query;
    }

    /**
     * Scope: only available (non-archived, non-rented) listings.
     */
    public function scopeAvailable($query)
    {
        return $query->where(function ($q) {
            $q->where('listing_status', 'available')->orWhereNull('listing_status');
        });
    }

    /**
     * Scope: only archived or rented listings.
     */
    public function scopeArchived($query)
    {
        return $query->whereIn('listing_status', ['archived', 'rented']);
    }

    /**
     * Scope: real listings only (excludes buildings which are just containers).
     * Includes standalone listings + listings inside buildings.
     */
    public function scopeRealListings($query)
    {
        return $query->where('type', '!=', 'Building')->whereNull('project_id');
    }

    /**
     * Scope: top-level listings only (no children of buildings or parent listings).
     */
    public function scopeTopLevel($query)
    {
        return $query->whereNull('parent_listing_id')->whereNull('building_id');
    }

    /**
     * Scope: listings within a specific project, or exclude project listings.
     */
    public function scopeProjectIsolated($query, ?int $projectId)
    {
        if ($projectId) {
            return $query->where('project_id', $projectId);
        }
        return $query->whereNull('project_id');
    }
}
