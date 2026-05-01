# AI Anomaly Detector

## Objective

This project is a simple web-based anomaly detection app built with PHP, JavaScript, and D3.js. Its goal is to let a user upload or paste numeric data, run Z-score-based anomaly detection on the server, and visualize the results in an interactive chart.

## Dataset Description

The app accepts one-dimensional numeric datasets from either:

- a `.csv` or `.txt` file
- manually pasted values separated by commas, spaces, or new lines

Two sample datasets were added for testing:

1. `data/clean_data.csv`
   A small clean dataset with tightly grouped values around 14.

   ```text
   12, 13, 14, 15, 14, 13, 15, 16, 14, 13, 15, 14
   ```

2. `data/polluted_data.csv`
   The same base data, intentionally polluted with large outliers.

   ```text
   12, 13, 14, 15, 14, 13, 15, 16, 14, 13, 15, 14, 55, 72
   ```

## Algorithm and Formula Used

The current implementation uses the **Z-score** method.

### Mean

\[
\mu = \frac{\sum x_i}{n}
\]

### Standard Deviation

\[
\sigma = \sqrt{\frac{\sum (x_i - \mu)^2}{n}}
\]

### Z-score

\[
z = \frac{x - \mu}{\sigma}
\]

A point is marked as an anomaly when:

\[
|z| \geq \text{threshold}
\]

In this app, the threshold is controlled by a slider in the UI and is sent to `detect.php` during each run.

## How the App Works

1. The user uploads or pastes numeric data.
2. `app.js` parses the values and sends them to `detect.php` using `fetch()`.
3. `detect.php` computes:
   - original data points
   - mean
   - standard deviation
   - threshold
   - per-point Z-score and anomaly flag
4. The response is rendered as a D3.js chart.
5. The slider can be adjusted to re-run detection without reloading the page.

## Test Results

The app was tested with both sample datasets using a threshold of `2.0`.

### A. Clean Data

- File: `data/clean_data.csv`
- Mean: `14.00`
- Standard deviation: `1.0801`
- Result: `0 anomalies detected`

Observation:
The values are closely grouped, so none of the points exceeded the threshold.

### B. Polluted Data with Intentional Outliers

- File: `data/polluted_data.csv`
- Mean: `21.07`
- Standard deviation: `17.6452`
- Result: `1 anomaly detected`
- Detected anomaly: value `72` with z-score about `2.89`

Observation:
The inserted values `55` and `72` shifted the mean upward and increased the standard deviation. Because of that, `72` was clearly flagged, but `55` was not flagged at the `2.0` threshold. This shows an important limitation of Z-score detection: strong outliers can inflate the standard deviation and hide moderate outliers.

## Screenshots

Replace these placeholders with actual screenshots before submission.

### Home / Input Screen

![Home / Input Screen](assets/home.png)

### Detection Result on Clean Data

![Detection Result on Clean Data](assets/clean.png)

### Detection Result on Polluted Data

![Detection Result on Polluted Data](assets/polluted.png)

## How to Run the App

### Requirements

- PHP installed locally
- A browser

### Steps

1. Open a terminal in the project folder:

   ```powershell
   cd c:\apps\acads\Y3S2\anomaly_delector
   ```

2. Start PHP's built-in server:

   ```powershell
   php -S localhost:8000
   ```

3. Open the app in your browser:

   ```text
   http://localhost:8000/index.php
   ```

4. Upload one of the sample datasets from the `data/` folder or paste values manually.
5. Click **Run Detection**.
6. Adjust the threshold slider to see the chart and anomaly results update.

## Files Used

- `index.php` - front-end page structure
- `app.js` - client-side logic, fetch request, and D3 chart rendering
- `detect.php` - PHP back-end anomaly detection logic
- `style.css` - UI styling
- `data/clean_data.csv` - clean sample dataset
- `data/polluted_data.csv` - intentionally polluted sample dataset

## Reflection on Results


I chose the Z-score method. It was a good fit for this activity because it is simple to implement, easy to explain, and works well for showing how far each value is from the mean in terms of standard deviations. It also matched the project requirement nicely since the backend could return the mean, standard deviation, threshold, and anomaly flag directly.

Changing the threshold had a clear effect on how many anomalies were detected. A lower threshold made the detector more sensitive, so more points were marked as anomalies. A higher threshold made it stricter, so only the most extreme values were flagged. In the polluted dataset, this was especially noticeable: at a threshold of 2.0, the value 72 was detected, while 55 was not, because the larger outliers also increased the standard deviation.

If this tool were deployed in a real-world setting like a POS system or sensor network, I would add features such as:

- real-time monitoring and automatic refresh
- alert notifications by email, SMS, or dashboard warning
- anomaly history and report export
user authentication and roles
- support for multiple detection methods like IQR or MAD
- filtering by time range, device, or branch
- database storage for logs and past datasets

The most difficult part was making the front end and backend work together smoothly while keeping the detection interactive. At first, the logic was running only in the browser, but the requirement was to process the data in detect.php. I resolved that by moving the detection request to fetch(), returning structured JSON from PHP, and then updating the D3 chart based on the server response. Another challenge was noticing that Z-score can miss some moderate outliers when extreme values inflate the standard deviation, and I addressed that in the reflection by explaining it as a limitation of the method.

This implementation works well for demonstrating basic anomaly detection in a simple and interactive way. The clean dataset behaved exactly as expected, with no false positives. The polluted dataset also showed that the system can detect obvious extreme values.

At the same time, the results highlight a limitation of the Z-score approach. Because mean and standard deviation are both affected by extreme values, some outliers may become less visible after the data distribution is distorted. For larger or noisier real-world datasets, a more robust method such as IQR or MAD could be a useful improvement.

Overall, the app succeeds as a clear educational example of anomaly detection, back-end processing in PHP, and front-end visualization with D3.js.
