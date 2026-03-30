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
}
