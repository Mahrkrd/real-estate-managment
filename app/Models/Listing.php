<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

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
}
