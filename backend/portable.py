"""Portable scoring parameters for the eight-feature logistic baseline."""

import math


def export_parameters(artifact):
    """Extract aggregate parameters from the trusted, locally fitted pipeline."""
    pipeline = artifact["model"].named_steps
    transform = pipeline["preprocess"].named_transformers_
    numeric = transform["numeric"].named_steps
    categorical = transform["categorical"].named_steps
    encoder = categorical["encode"]
    scaler = numeric["scale"]
    fields = artifact["features"]
    n = len(scaler.mean_)
    if (list(pipeline["preprocess"].feature_names_in_) != fields
            or any(len(c) != 2 for c in encoder.categories_)
            or list(encoder.drop_idx_) != [0] * len(encoder.categories_)
            or len(pipeline["model"].coef_[0]) != len(fields)
            or list(pipeline["model"].classes_) != [0, 1]):
        raise ValueError("Expected the binary logistic baseline with binary categories")
    params = {key: artifact[key] for key in (
        "model_id", "population", "outcome", "training_n", "training_events",
        "training_bounds", "calibrated", "features"
    )}
    params["intercept"] = float(pipeline["model"].intercept_[0])
    params["terms"] = {}
    for i, field in enumerate(fields):
        if i < n:
            term = dict(fill=float(numeric["impute"].statistics_[i]),
                        mean=float(scaler.mean_[i]), scale=float(scaler.scale_[i]))
        else:
            term = dict(fill=float(categorical["impute"].statistics_[i-n]),
                        positive=float(encoder.categories_[i-n][1]))
        term["coefficient"] = float(pipeline["model"].coef_[0, i])
        term["reference"] = float(artifact["reference_transformed"][i])
        params["terms"][field] = term
    return params


def sigmoid(value):
    if value >= 0:
        return 1 / (1 + math.exp(-value))
    exp_value = math.exp(value)
    return exp_value / (1 + exp_value)


def score(params, row):
    logit = reference = params["intercept"]
    contributions = {}
    for field in params["features"]:
        term = params["terms"][field]
        value = row[field] if row[field] is not None else term["fill"]
        if "positive" in term:
            x = float(value == term["positive"])
        else:
            x = (value - term["mean"]) / term["scale"]
        logit += x * term["coefficient"]
        reference += term["reference"] * term["coefficient"]
        contributions[field] = (x - term["reference"]) * term["coefficient"]
    return sigmoid(logit), sigmoid(reference), contributions
