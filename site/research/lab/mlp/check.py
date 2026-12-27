"""Small numerical checks for the network, using synthetic inputs only."""
import numpy as np
import mlp


def check_gradients():
    g = np.random.default_rng(51)
    x = g.normal(size=(7, 8))
    y = g.integers(0, 3, size=7)
    weights = [g.normal(size=s)*.15 for s in [(8, 4), (4,), (4, 5), (5,), (5, 3), (3,)]]

    def objective():
        p, _ = mlp.forward(weights, x)
        return -np.log(p[np.arange(len(y)), y]).mean()

    p, saved = mlp.forward(weights, x)
    gradients = mlp.backward(weights, saved, p, y)
    errors = []
    for j, w in enumerate(weights):
        for k in np.ndindex(*w.shape):
            prior = w[k]
            w[k] = prior + 1e-6
            plus = objective()
            w[k] = prior - 1e-6
            minus = objective()
            w[k] = prior
            errors.append(abs(gradients[j][k] - (plus - minus) / 2e-6))
    if max(errors) > 1e-7:
        raise AssertionError("Gradient check failed")
    print("Largest absolute gradient error", max(errors))


def check_masks():
    g = np.random.default_rng(2025)
    x = g.normal(size=(31, 5, 44)).astype(np.float32)
    z = mlp.inputs(x, np.arange(1, 32))
    for m in range(1, 32):
        for j in range(5):
            bit = int(bool(m & (1 << j)))
            if not np.array_equal(z[m-1, j*44:(j+1)*44], bit*x[m-1, j]) or z[m-1, 220+j] != bit:
                raise AssertionError("Mask mismatch")
    print("All sensor masks passed")


if __name__ == "__main__":
    check_gradients()
    check_masks()
