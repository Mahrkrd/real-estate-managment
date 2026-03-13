<?php
use App\Models\Listing;
foreach(Listing::all() as $l) {
    echo json_encode([
        'id' => $l->id,
        'title' => $l->title,
        'admin_id' => $l->admin_id,
        'parent_id' => $l->parent_listing_id,
        'status' => $l->listing_status
    ]) . "\n";
}
