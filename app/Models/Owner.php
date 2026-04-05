<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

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
}
