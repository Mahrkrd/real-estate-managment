<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use App\Models\Building;
use App\Models\Owner;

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

    public function buildings()
    {
        return $this->hasMany(Building::class)->orderBy('priority')->orderByDesc('id');
    }

    public function owners()
    {
        return $this->belongsToMany(Owner::class, 'project_owners')->withTimestamps();
    }
}
