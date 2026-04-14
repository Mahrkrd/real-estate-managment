<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Contract extends Model
{
    use HasFactory;

    protected $fillable = [
        'admin_id',
        'owner_id',
        'buyer_owner_id',
        'listing_id',
        'contract_number',
        'contract_date',
        'sale_price',
        'status',
        'language',
        'contract_type',
        'seller_name',
        'seller_phone',
        'buyer_name',
        'buyer_phone',
        'is_hidden'
    ];

    protected $casts = [
        'contract_date' => 'date',
        'sale_price' => 'decimal:2',
        'is_hidden' => 'boolean'
    ];

    public function admin()
    {
        return $this->belongsTo(Admin::class);
    }

    public function owner()
    {
        return $this->belongsTo(Owner::class);
    }

    public function buyerOwner()
    {
        return $this->belongsTo(Owner::class, 'buyer_owner_id');
    }

    public function listing()
    {
        return $this->belongsTo(Listing::class);
    }

    public function landContract()
    {
        return $this->hasOne(LandContract::class);
    }

    public function financeContract()
    {
        return $this->hasOne(FinanceContract::class);
    }

    public function rentContract()
    {
        return $this->hasOne(RentContract::class);
    }

    // ─── Reusable Query Scopes ──────────────────────────────

    /**
     * Scope: only contracts belonging to the given admin.
     * Super admins see all contracts (pass null to skip).
     */
    public function scopeForAdmin($query, ?int $adminId)
    {
        if ($adminId !== null) {
            return $query->where('admin_id', $adminId);
        }
        return $query;
    }

    /**
     * Scope: exclude cancelled contracts.
     */
    public function scopeNotCancelled($query)
    {
        return $query->where('status', '!=', 'cancelled');
    }

    /**
     * Scope: only visible (non-hidden) contracts.
     */
    public function scopeVisible($query)
    {
        return $query->where('is_hidden', false);
    }

    /**
     * Scope: contracts for a specific project (via listing relationship).
     */
    public function scopeForProject($query, int $projectId)
    {
        return $query->whereHas('listing', function ($q) use ($projectId) {
            $q->where('project_id', $projectId);
        });
    }

    /**
     * Scope: contracts involving a specific owner (as seller or buyer).
     */
    public function scopeForOwner($query, int $ownerId)
    {
        return $query->where(function ($q) use ($ownerId) {
            $q->where('owner_id', $ownerId)
              ->orWhere('buyer_owner_id', $ownerId);
        });
    }
}
