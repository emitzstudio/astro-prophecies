#!/usr/bin/env bash
# Downloads generated shop category art and converts to 640px WebP in public/shop/.
set -e
B=https://c7oi8xwbvmyqmdwypgl42.rork.app/~assets/img
while read name id; do
  curl -sfL "$B/$id.png" -o /tmp/shopimg/$name.png
  python3 -c "from PIL import Image;im=Image.open('/tmp/shopimg/$name.png').convert('RGB');im.thumbnail((640,640));im.save('public/shop/$name.webp','WEBP',quality=78)"
done <<LIST
shop_gemstones 2d092bf5-72d0-4c40-9c7d-8122aca67e03
shop_malas 650ec93e-289a-4d4e-82ff-33dbefe4dfe6
shop_jewellery ad6d26fb-1cee-4c0d-a9ed-1f0fbd8184a9
shop_puja c8a15d86-c219-418d-a33f-6b564cddfc00
shop_yantras 56d70ef1-7a0c-44b8-9577-2ccaa0d91401
shop_books_tools 4c0632dd-be9d-4792-b0a5-37cd12b96276
shop_divination 592665b8-2810-4b2a-a68b-7dcfb63c01d5
shop_vastu 3fa977b5-05a9-475d-8302-899634a3dbe9
shop_aroma 7accaf56-33ae-49eb-8c29-8b13b0c3c129
shop_bundles 00ab5aec-772d-4275-a615-d4aadd806e7f
b2b_gemstones 597e18e8-62b1-451e-9ff8-f60940c4b37c
b2b_rudraksha 671b7ad7-6327-466c-aeae-696fef96d82a
b2b_samagri 1fdd742b-257e-42ba-8f03-41006bd778d2
b2b_temple 6bd2208e-47e3-4bfb-baae-bbba8c53e4c4
b2b_crystals ac32a38d-e93d-43c4-9584-d314de6dfded
b2b_hampers 332e00ec-2001-42b8-b4e8-fad0194e0aa8
LIST
