<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Building extends Model
{
    use HasFactory;

    protected $fillable = [
        'admin_id',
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
    ];

    protected $casts = [
        'images' => 'array',
        'lat'    => 'double',
        'lng'    => 'double',
    ];

    public function admin()
    {
        return $this->belongsTo(Admin::class);
    }

    public function listings()
    {
        return $this->hasMany(Listing::class);
    }

    public function salesHistory()
    {
        return $this->hasMany(BuildingSalesHistory::class);
    }
}
