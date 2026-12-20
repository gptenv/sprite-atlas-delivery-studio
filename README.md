# Sprite Atlas Delivery Studio

[Live workspace](https://sprite-atlas-delivery-studio.pages.dev/) for packing PNG animation frames into a texture atlas, Phaser-style JSON hash, animation timing metadata and a QC report.

Free browser builds support eight frames. The paid API supports up to 64 frames for 20 USDC on Base, subject to a 3 MiB PNG total and 4-megapixel input limit. Stripe checkout requires STUDIO_STRIPE_SECRET_KEY. Manual payment instructions are at /payments.

Inputs are non-interlaced 8-bit RGB or RGBA PNGs up to 512 pixels per side. Options include transparent trimming, padding and edge extrusion. Packing uses a shelf layout without rotation, with a 2048-pixel maximum atlas side. Frame order follows input order.

The examples directory includes synthetic frames, output files and a LoaF archive with verified PNGSpeak and exact gptgif carriers. Keep the carrier unchanged for exact recovery. This sample capsule was created with Media Lab. The hosted packer exports ZIP and JSON.

## Development

Run npm ci, npm test and npm run build:pages. Deploy pages/ to Cloudflare Pages with nodejs_compat. The MCP endpoint is /mcp. POST /v1/preview accepts frames with name, png (base64) and duration in milliseconds. POST /v1/pack requires x402 payment for larger batches. Paid requests send PNG bytes to the service.

MIT licensed.
