"""Train both models and write the files to publish on Hugging Face."""

import json
from pathlib import Path

from xor import model_mlx, model_torch, train_mlx, train_torch
from xor.weights import SEED, initial_weights, parameters

MODELS = Path(__file__).parents[2] / "models"
FOLDERS = {
    "xor-mlx": (model_mlx, train_mlx),
    "xor-pytorch": (model_torch, train_torch),
}


def export(directory=MODELS, epochs=1000, rate=0.5):
    for name, (model, training) in FOLDERS.items():
        folder = Path(directory) / name
        folder.mkdir(parents=True, exist_ok=True)
        net = model.from_lists(initial_weights(SEED))
        losses = training.train(net, epochs, rate)
        model.save(net, folder / "model.safetensors")
        config = {
            "model_type": "xor",
            "inputs": 2,
            "hidden": 2,
            "outputs": 1,
            "parameters": len(parameters(model.to_lists(net))),
            "activation": "tanh",
            "seed": SEED,
            "epochs": epochs,
            "learning_rate": rate,
            "loss": round(losses[-1], 6),
        }
        (folder / "config.json").write_text(json.dumps(config, indent=2) + "\n")


if __name__ == "__main__":
    export()
