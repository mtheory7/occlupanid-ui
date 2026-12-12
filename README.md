# [occlupanid-ui](https://thespecial314.com/)
occlupanid-ui is a React / JavaScript based frontend that hits a Java / Spring Boot [backend](https://github.com/mtheory7/OcclupanID-service) to classify occlupanid by genus/species. occlupanid-ui is currently deployed to AWS using Amplify.

[OcclupanID](https://github.com/mtheory7/OcclupanID) <= this repository's documentation will state which occlupanid are currently supported

Genus/species names come from the amazing [HORG - The Holotypic Occlupanid Research Group](https://www.horg.com/horg/)

This frontend's main functionality is to allow a user to either select a file or take a picture of an occlupanid and identify it by genus/species. It prints the most likely candidates based on the model's prediction. The UI will display the image about to be sent to the backend/model and only sends the displayed 224x224px for classification. Example images can be found [here](https://github.com/mtheory7/OcclupanID/tree/main/trainingData/data_resized).

Screenshot of UI

![Screenshot of UI](screenshot.png)