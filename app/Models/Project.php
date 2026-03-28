<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Project extends Model
{
    use HasFactory;

    protected $fillable = [
        'admin_id',
        'name',
        'description',
        'lat',
        'lng',
        'images',
        'developer_name',
        'city',
        'country',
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
}
