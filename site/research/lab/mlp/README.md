# A small neural classifier for XRF V2

Can a few seconds of wrist, pocket or head motion distinguish one action from another? This supplementary experiment classifies intervals whose start and end times are already known. It uses a single network for all 31 nonempty combinations of five inertial sensors. The network sees neither Wi-Fi nor earbuds.

## What the scores mean

The original [XRF V2](https://doi.org/10.1145/3749521) split contains 682 training sequences and 171 test sequences. The same participants appear in both sets. Training and normalization use the training split alone. Inference uses the 1,650 prompted intervals from the test split. The unit of accuracy is one interval. Per-class recall divides the number correctly classified by the number of true intervals in that class. The 31 evaluations reuse the same intervals.

The classifier gets the benefit of known boundaries and does not search for actions in an untrimmed recording. Its accuracy and the paper's temporal localization mAP answer different questions. The score beside a prediction is its softmax output. These scores have no separate calibration step and can be high on an incorrect classification. The experiment makes no estimate of performance on new participants.

## Model

- The [original sensor order](https://github.com/airslab2020/XRFV2/blob/691a24fbc88dedfcebb26954c94a831333665f36/dataset/modality/imu.py) is glasses, left wrist, right wrist, left pocket and right pocket. Their mask bits have values 1, 2, 4, 8 and 16. The [original action mapping](https://github.com/airslab2020/XRFV2/blob/691a24fbc88dedfcebb26954c94a831333665f36/dataset/action.py) merges walking IDs 24 through 28 into one of 30 classes. The page abbreviates the desk lamp label.
- For each interval and location, take the first, middle and last two seconds of the processed 50 Hz readings. The three windows may overlap. Each contributes six axis means and six log standard deviations. The three mean angular rates use the inverse hyperbolic sine transform.
- Subtract the window means, apply a Hann window and compute the real FFT. Sum squared magnitudes over the three axes of each sensor type, then average across windows. Sum the resulting energies in bands bounded by 0.5, 2, 5, 10 and 25 Hz, with each shared edge assigned to the upper band. Log energies add eight values to the 36 time-domain features per location.
- Standardize each of the 220 features with training means and population standard deviations. Clip values to the range from −6 to 6. Zero the 44 features of each unselected position and append five availability bits. The 225 inputs contain no explicit duration, room, participant or recording identifier.
- The network has two hidden layers with 256 and 128 ReLU units and a 30-way softmax. It contains 94,622 trainable parameters. Training uses 20% dropout after each hidden layer and unweighted cross-entropy. Each epoch presents each training interval twice in shuffled batches of up to 128. Every presentation draws a fresh sensor mask uniformly from 1 through 31.
- The seed is 3749521. AdamW uses decay 0.0001 on weight matrices, β₁ = 0.9, β₂ = 0.999 and ε = 10⁻⁸. The learning rate follows a cosine schedule from 0.0015 to 0.00008 over 120 epochs. The final epoch supplies the checkpoint. The learning curve reports training loss and accuracy after each epoch with all five positions enabled and dropout disabled.

## Reproduce

Follow the [shared setup and data instructions](../README.md) to create the private caches and set the shell variables. Run these commands from the parent directory, `research/lab`. The training reader accepts either the supplied compact `train.csv` or the original release with its `file_name` column. Both must restore the exact recording order used to train the supplied checkpoint.

```sh
python3 mlp/check.py
python3 mlp/mlp.py --test "$TEST" --weights mlp/mlp.npz --output "$OUT/mlp.js"
python3 mlp/export.py --test "$TEST" --weights mlp/mlp.npz --output "$OUT/inference.js" --verify "$OUT/mlp.js"
```

The shared instructions include the commands for a fresh training run. The evaluation command writes `mlp.js`. The export command builds `inference.js`, which contains the standardized test features, weights, biases, class names and lookup offsets. Verification compares all 51,150 top-three rankings and probabilities against the NumPy forward pass, plus the rounded scores and correct counts against `mlp.js`.

## Browser API

Load inference.js and call `window.XRF_infer("15_3_13", 0, 7)`. The arguments identify a recording, a zero-based action index and a sensor mask. Mask 7 selects the glasses and both wrists. The return value is a ranked list of three objects with `index`, `label` and `probability`. The denominator for each probability includes all 30 actions. The browser works offline and recomputes the scores from the selected inputs. It does not use the cached labels to make predictions.
