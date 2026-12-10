# Apps

Twenty apps in this repository, following the modular product architecture in [PRODUCT_DIRECTION.md](../docs/product/PRODUCT_DIRECTION.md#architecture-agreed).

- `fundraising/nonprofit-fundraising`: the core Fundraising for Twenty app.
- `fundraising/<extension>`: optional extensions that build on core, starting with `fundraising/gift-aid`. Extensions depend only on core, never on each other.
- `custom/<org>`: organisation-specific apps and configuration.
- `demos/<name>`: sales and prototype apps (the NGF demo lives on branch `demos/ngf`). Demos inform the product but are not part of it.
