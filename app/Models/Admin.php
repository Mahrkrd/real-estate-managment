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
        'account_plan',
        'plan_started_at',
        'plan_expires_at',
        'is_suspended',
        'system_language',
        'contract_language',
        'permissions',
        'office_name',
        'phone_1',
        'phone_2',
        'manager_name',
        'address',
        'office_logo',
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected $casts = [
        'permissions' => 'array',
        'email_verified_at' => 'datetime',
        'plan_started_at' => 'datetime',
        'plan_expires_at' => 'datetime',
        'is_suspended' => 'boolean',
        'password' => 'hashed',
    ];

    /**
     * Check if account plan has expired.
     */
    public function isPlanExpired(): bool
    {
        if (!$this->plan_expires_at) {
            return false;
        }
        return now()->greaterThan($this->plan_expires_at);
    }

    /**
     * Days remaining before plan expires.
     */
    public function daysRemaining(): ?int
    {
        if (!$this->plan_expires_at) {
            return null;
        }
        $diff = now()->diffInDays($this->plan_expires_at, false);
        return max(0, (int) $diff);
    }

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

    public function favorites()
    {
        return $this->hasMany(Favorite::class);
    }
}
