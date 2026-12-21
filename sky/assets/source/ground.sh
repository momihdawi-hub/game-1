# Pass the two four-quadrant paintings as arguments.
set -eu
for entry in grass drygrass forestfloor rock sand farmland burnt runway; do
    i=${i:-0}
    if [ "$i" -lt 4 ]; then src=$1; else src=$2; fi
    x=$((i%2*540+14))
    y=$((i/2%2*540+14))
    magick "$src" -resize 1080x1080! -crop 512x512+$x+$y +repage \
      \( +clone -flop \) +append \( +clone -flip \) -append -quality 24 "ground/$entry.webp"
    magick "ground/$entry.webp" -colorspace Gray -blur 0x1.1 -bias 50% -virtual-pixel tile \
      \( +clone -convolve '0,0,0,-1.5,0,1.5,0,0,0' \) \
      \( +clone -fill '#fafafa' -colorize 100 \) \
      \( -clone 0 -convolve '0,-1.5,0,0,0,0,0,1.5,0' \) \
      -delete 0 -swap 1,2 -set colorspace sRGB -combine -quality 72 "ground/$entry-normal.webp"
    i=$((i+1))
done
