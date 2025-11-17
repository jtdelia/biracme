# BIRACME (Bulk Image Resizing And Captioning Made Easy)
BIRACME is a fork of Birme optimized for image diffusion models for model training. When training these models we need high quality and cropped training images at 512x512.  Biracme is the best tool for resizing images and adding captions to your images.

If you add captions, they will be saved along with the output images using the same filename with a .txt extension.

## Local Install
Clone the repository and open index.html in your favorite browser (excluding Firefox).  Feel free to bookmark!
```bash
git clone https://github.com/jtdelia/biracme.git
cd birme-sd-variant
python -m webbrowser index.html  # or simply open the index.html file
```

## Run with Docker-Compose
```bash
git clone https://github.com/jtdelia/biracme.git
cd biracme
docker-compose up -d
# Open browser to => http://<HOST_IP>:8080
```



## Authors
- [Original Birme Author, support them](https://www.birme.net/)
- BIRACME fork and enhancements by [livelifebythecode](https://github.com/livelifebythecode)

## Extra
The Hermite quality option uses the [Hermite resize library](https://github.com/viliusle/Hermite-resize) so you can experiment with what gives you the best quality image for your source images.
