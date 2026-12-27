"""Write the model to publish on Hugging Face, and what its demo reads."""

import json
from pathlib import Path

from pca import digits, model

ROOT = Path(__file__).parents[2]


def export(directory=ROOT):
    data = digits.load()
    pca = model.fit(data.train)

    folder = Path(directory) / "models" / "pca-digits"
    space = Path(directory) / "space"
    for path in (folder, space):
        path.mkdir(parents=True, exist_ok=True)
        model.save(pca, path / "model.safetensors")

    config = {
        "model_type": "pca",
        "inputs": pca.components.shape[1],
        "components": pca.components.shape[0],
        "largest_pixel": 16,
        "training_images": len(data.train),
        "test_images": len(data.test),
        "standardized": False,
    }
    (folder / "config.json").write_text(json.dumps(config, indent=2) + "\n")

    # One character per pixel: 0 to 16, written in base 17.
    images = {
        "labels": "".join(str(label) for label in data.test_labels),
        "pixels": "".join(
            "0123456789abcdefg"[int(value)] for value in data.test.ravel()
        ),
    }
    (space / "images.json").write_text(json.dumps(images, indent=2) + "\n")


if __name__ == "__main__":
    export()
