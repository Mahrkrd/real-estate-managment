<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class FinanceContract extends Model
{
    use HasFactory;

    protected $fillable = [
        'contract_id',
        // Legacy installment-based fields (nullable)
        'total_price',
        'down_payment',
        'remaining_balance',
        'installment_count',
        'installment_amount',
        'payment_frequency',
        'payment_schedule',
        // Step 2 receipt payload stored as JSON
        'receipt_data',
    ];

    protected $casts = [
        'payment_schedule' => 'array',
        'receipt_data'     => 'array',
        'total_price'      => 'decimal:2',
        'down_payment'     => 'decimal:2',
        'remaining_balance'=> 'decimal:2',
        'installment_amount' => 'decimal:2',
    ];

    public function contract()
    {
        return $this->belongsTo(Contract::class);
    }
}
