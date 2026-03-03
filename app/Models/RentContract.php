<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class RentContract extends Model
{
    use HasFactory;

    protected $fillable = [
        'contract_id',
        'rent_type',
        'monthly_rent',
        'rent_currency',
        'rent_start_date',
        'rent_end_date',
        'rent_duration_months',
        'deposit_amount',
        'payment_method',
        'contract_data',
    ];

    protected $casts = [
        'monthly_rent'     => 'decimal:2',
        'deposit_amount'   => 'decimal:2',
        'rent_start_date'  => 'date',
        'rent_end_date'    => 'date',
        'contract_data'    => 'array',
    ];

    public function contract()
    {
        return $this->belongsTo(Contract::class);
    }
}
