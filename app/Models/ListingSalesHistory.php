<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class ListingSalesHistory extends Model
{
    use HasFactory;

    protected $table = 'listing_sales_history';

    protected $fillable = [
        'listing_id',
        'owner_name',
        'owner_phone',
        'sold_price',
        'sold_date',
        'contract_number',
        'transaction_type'
    ];

    protected $casts = [
        'sold_price' => 'decimal:2',
        'sold_date' => 'date'
    ];

    public function listing()
    {
        return $this->belongsTo(Listing::class);
    }
}
