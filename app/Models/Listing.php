<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Listing extends Model
{
    use HasFactory;

    protected $fillable = [
        'admin_id',
        'building_id',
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
        'lat',
        'lng',
        'images',
        'listing_status',
        'apartments'
    ];

    protected $casts = [
        'images' => 'array',
        'apartments' => 'array',
        'price' => 'decimal:2',
        'area' => 'decimal:2',
        'lat' => 'double',
        'lng' => 'double'
    ];

    public function admin()
    {
        return $this->belongsTo(Admin::class);
    }

    public function building()
    {
        return $this->belongsTo(Building::class);
    }

    public function contracts()
    {
        return $this->hasMany(Contract::class);
    }

    public function salesHistory()
    {
        return $this->hasMany(ListingSalesHistory::class);
    }
}
