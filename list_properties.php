<?php
use App\Models\Listing;
foreach(Listing::all() as $l) {
    echo "ID: {$l->id} | Title: {$l->title} | Admin: {$l->admin_id} | Parent: {$l->parent_listing_id} | Status: {$l->listing_status}\n";
}
