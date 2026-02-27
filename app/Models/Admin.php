<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class Admin extends Authenticatable
{
    use HasApiTokens, HasFactory, Notifiable;

    protected $fillable = [
        'admin_number',
        'name',
        'email',
        'password',
        'role',
        'status',
        'system_language',
        'contract_language',
        'permissions'
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected $casts = [
        'permissions' => 'array',
        'email_verified_at' => 'datetime',
        'password' => 'hashed',
    ];

    public function listings()
    {
        return $this->hasMany(Listing::class);
    }

    public function contracts()
    {
        return $this->hasMany(Contract::class);
    }

    public function permissions_list()
    {
        return $this->belongsToMany(Permission::class, 'admin_permission');
    }
}
