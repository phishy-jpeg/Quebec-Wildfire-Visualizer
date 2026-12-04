/*
This file contains the javascript needed to create the map object.
It creates a map object from maplibre and creates filters. 
*/
// Loading maplibre for my basmap 
import * as maplibregl from 'https://unpkg.com/maplibre-gl@6.12.0/dist/maplibre-gl.mjs';
import { initializeYearFilter } from './year-filter.js';
import { rememberView } from './remember.js';

// Registering PMTiles source protocol so vector tiles can be read
const protocol = new pmtiles.Protocol();
maplibregl.addProtocol("pmtiles", protocol.tile);

// Creating constants for the all the fire data sources and layers
const fireUrl = new URL('../data/FEUX_PROV.pmtiles', import.meta.url).href;
const fireAnciensUrl = new URL('../data/FEUX_ANCIENS_PROV.pmtiles', import.meta.url).href;
const fireSourceIds = ['feux_prov', 'feux_ancien'];
const fireLayerIds = ['fires-fill', 'fires-ancien-fill'];
const watershedLayerIds = ['watersheds-hit-area', 'watersheds'];
const fireDataStatus = document.getElementById('fire-data-status');
const downloadFireStatus = document.getElementById('download-fire-status');
const downloadOpenFireButton = document.getElementById('download-open-fire');
const downloadVisibleFiresButton = document.getElementById('download-visible-fires');

// Creating the map element
const map = new maplibregl.Map({
    container: "map",
    zoom: 4, // Zoom level 
    center: [-70, 53], // Start area on the map 
    style: "https://styles.maptoolkit.org/summer.json", // Basemap style
    attributionControl: { compact: false }, // Attribution for the map 
});

// Remembering the users last view using the code in remember.js
rememberView(map);

const scale = new maplibregl.ScaleControl({ // Scale control for the map from maplibre
  unit: 'metric'       
});
map.addControl(scale, 'bottom-left');

// Display an error if the wildfire data can't be loaded; transparency for the user
map.on('error', (event) => {
    if (!fireSourceIds.includes(event.sourceId)) return;

    fireDataStatus.textContent = 'Wildfire data could not be loaded. Please refresh the page.';
    fireDataStatus.classList.add('fire-data-status-error');
});

/* 
Function for getting rid of "Data loading" once the data has loaded
*/
function hideFireDataStatusWhenLoaded() {
    const allFireSourcesLoaded = fireSourceIds.every((sourceId) =>
        map.getSource(sourceId) && map.isSourceLoaded(sourceId)
    );

    if (allFireSourcesLoaded) {
        fireDataStatus.hidden = true;
        downloadVisibleFiresButton.disabled = false;
        map.off('idle', hideFireDataStatusWhenLoaded);
    }
}

/* 
Adding layers to the map
*/
map.on('load', () => {
    map.addSource('quebec-watersheds', { // Watershed layer 
        'type': 'geojson',
        'data': 'data/watersheds.geojson', 
    });
    map.addLayer({
        'id': 'watersheds-hit-area',
        'type': 'fill',
        'source': 'quebec-watersheds',
        'layout': {
            'visibility': watershedsToggle.checked ? 'visible' : 'none'
        },
        'paint': {
            'fill-color': '#691cc8',
            'fill-opacity': 0.01
        }
    });
    map.addLayer({
        'id': 'watersheds',
        'type': 'line',
        'source': 'quebec-watersheds',
        'layout': {
            'visibility': watershedsToggle.checked ? 'visible' : 'none'
        },
        'paint': {
            'line-color': '#691cc8',
            'line-width': 0.3
        }
    });
    // Show watershed details unless a fire overlaps the clicked point.
    map.on('click', 'watersheds-hit-area', (e) => {
        // Check fire layers at the click location to avoid opening both popups
        const visibleFireLayers = fireLayerIds.filter((layerId) => map.getLayer(layerId));
        if (map.queryRenderedFeatures(e.point, { layers: visibleFireLayers }).length > 0) {
            return; // Return early if a fire is clicked so the watershed popup doesn't open
        }

        const properties = e.features?.[0]?.properties;
        const watershedName = properties?.WSCSDA_EN ?? 'Unavailable';

        // Creating text content to display the info 
        const popupContent = document.createElement('div');
        popupContent.textContent = `Watershed: ${watershedName}`;

        new maplibregl.Popup()
            .setLngLat(e.lngLat)
            .setDOMContent(popupContent)
            .addTo(map);
    });
    // Indicate that watershed polygons can be clicked
    map.on('mouseenter', 'watersheds-hit-area', () => {
        map.getCanvas().style.cursor = 'pointer';
    });
    // Normal curser after the mouse leaves the watershed polygon
    map.on('mouseleave', 'watersheds-hit-area', () => {
        map.getCanvas().style.cursor = '';
    });
    map.addSource('quebec-border', {// Adding quebec border polygon and layer to the map 
        'type': 'geojson',
        'data': 'data/quebec_polygon.geojson', 
    });
    map.addLayer({
        'id': 'quebec-border',
        'type': 'line',
        'source': 'quebec-border',
        'layout': {
            'visibility': quebecBorderToggle.checked ? 'visible' : 'none'
        },
        'paint': {
            'line-color': '#000000',
            'line-width': 0.8
        }
    });
    map.addSource('feux_prov', { // Adding the fire data to the map 
        type: 'vector',
        url:  `pmtiles://${fireUrl}`, // pmtiles syntax
    });
    map.addLayer({
        id: 'fires-fill',
        type: 'fill',
        source: 'feux_prov',
        'source-layer': 'FEUX_PROV',
        paint: { // So the fire opacity changes when clicked and it is clear the fire border
            'fill-color': '#ff0000',
            'fill-opacity': [ // Boolean so dif opacity when clicked
                'case',
                ['boolean', ['feature-state', 'clicked'], false],
                0.8,
                0.5
            ], // Boolean so dif outline when clicked 
            'fill-outline-color': [
                'case',
                ['boolean', ['feature-state', 'clicked'], false],
                '#ffe600',
                '#4f0000'
            ]
        }
    });
    map.addSource('feux_ancien', { // Loading the historic wildfire dataset
        type: 'vector',
        url:  `pmtiles://${fireAnciensUrl}`, 
    });
    map.addLayer({
        id: 'fires-ancien-fill',
        type: 'fill',
        source: 'feux_ancien',
        'source-layer': 'FEUX_ANCIENS_PROV',
        paint: { // So that the opacity changes when clicked and its clear the fire border
            'fill-color': '#ff0000',
            'fill-opacity': [
                'case', // Boolean so dif opacity when clicked
                ['boolean', ['feature-state', 'clicked'], false],
                0.8,
                0.5
            ],
            'fill-outline-color': [
                'case', // Boolean so dif outline when clicked
                ['boolean', ['feature-state', 'clicked'], false],
                '#ffe600',
                '#4f0000'
            ]
        }
    });
    map.on('idle', hideFireDataStatusWhenLoaded); // Hide the loading message after both fire sources have finished loading
    fireLayersLoaded = true;
    // MEMORY: Restore the saved year selection 
    updateMapYearFilter(selectedFireYears);

    let openFire = null;
    let firePopup = null;

    /* 
    Open fire controls are disables until a fire is clicked and the popup is opened.
    This function updates the controls when a fire is clicked or the popup is closed.
    */
    function updateOpenFireControls() {
        downloadOpenFireButton.disabled = openFire === null;
        if (openFire) {
            downloadFireStatus.textContent = 'The open wildfire is ready to download.';
        } else {
            downloadFireStatus.textContent = 'Open a wildfire info popup to download that fire.';
        }
    }

    /* 
    Function that controls how the fire data is downloaded as a geojson file. 
    It takes the features and filename prefix as arguments.
    */
    function downloadFiresAsGeoJSON(features, filenamePrefix) {
        const geojson = {
            type: 'FeatureCollection',
            features,
        };
        const blob = new Blob([JSON.stringify(geojson, null, 2)], {
            type: 'application/geo+json',
        });
        const url = URL.createObjectURL(blob);
        const downloadLink = document.createElement('a');
        downloadLink.href = url;
        downloadLink.download = `${filenamePrefix}-${new Date().toISOString().slice(0, 10)}.geojson`;
        downloadLink.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 0);
    }

    /*
    Helper function to show the popup with the fire info
    */
    function showFireInfo(feature, source, sourceLayer, lngLat, details) {
        if (firePopup) {
            firePopup.remove(); // Removing the current popup if it exists so only one popup is open at a time
        }

        const target = { source, sourceLayer, id: feature.id };
        if (feature.id !== undefined) {
            map.setFeatureState(target, { clicked: true });
        }
        openFire = {
            target,
            id: feature.id,
            feature: {
                type: 'Feature',
                geometry: feature.geometry,
                properties: { ...feature.properties },
            },
        };

        const popupContent = document.createElement('div'); // Creating pop up element
        popupContent.textContent = details;
        const popup = new maplibregl.Popup()
            .setLngLat(lngLat)
            .setDOMContent(popupContent);
        firePopup = popup;
        popup.on('close', () => { // Closing the popup when the user clicks the close button on the popup
            if (firePopup !== popup) return;
            if (openFire?.id !== undefined) {
                map.setFeatureState(openFire.target, { clicked: false });
            }
            firePopup = null;
            openFire = null;
            updateOpenFireControls();
        });
        popup.addTo(map);
        updateOpenFireControls();
    }
    /*
    Function for handling the click event on a fire feature. It retrieves the year and area of the fire and shows the fire info in a popup.
    */
    function handleFireClick(e, source, sourceLayer, getYear) {
        const feature = e.features?.[0];
        const properties = feature?.properties;
        if (!properties) return;

        const year = getYear(properties) ?? 'Unknown'; 
        const area = properties.superficie ?? 'Unknown';
        showFireInfo(feature, source, sourceLayer, e.lngLat, `Fire year: ${year}\nFire size (ha): ${area}`);
    }
    // If a fire is open, download it as a GeoJSON file when the download button is clicked.
    downloadOpenFireButton.addEventListener('click', () => {
        if (!openFire) return; // If no open fire return
        downloadFiresAsGeoJSON([openFire.feature], 'wildfire');
    });

    // Retrieves all the visible vector tiles and downloads them as a GeoJSON file when the download button is clicked.
    // Visible fires means the vector tiles that are currently visible on the map, which includes theyre zoom level. 
    downloadVisibleFiresButton.addEventListener('click', () => {
        // Retrieving visible fires (only visible to minimize the download size)
        const visibleLayers = fireLayerIds.filter((layerId) =>
            map.getLayer(layerId) && map.getLayoutProperty(layerId, 'visibility') !== 'none'
        );
        // If not fires are visible print message saying so, and return 
        if (visibleLayers.length === 0) {
            downloadFireStatus.textContent = 'No wildfire layers are visible on the map.';
            return;
        }
        const renderedFeatures = map.queryRenderedFeatures(undefined, { layers: visibleLayers });
        const visibleFires = new Map();

        // Adding the info for each fire onto a new map 
        for (const feature of renderedFeatures) {
            const key = `${feature.source}:${feature.sourceLayer}:${feature.id ?? JSON.stringify([feature.geometry, feature.properties])}`;
            if (visibleFires.has(key)) continue;
            visibleFires.set(key, {
                type: 'Feature',
                geometry: feature.geometry,
                properties: { ...feature.properties },
            });
        }
        // If the resulting visible fires map is empty print message saying so and return 
        if (visibleFires.size === 0) {
            downloadFireStatus.textContent = 'No filtered wildfires are visible in the current map view.';
            return;
        }

        // Using the downloadFiresAsGeoJSON function to download the visible fires as a GeoJSON file
        downloadFireStatus.textContent = `Downloading ${visibleFires.size} filtered wildfires visible in the current map view.`;
        downloadFiresAsGeoJSON([...visibleFires.values()], 'visible-filtered-wildfires');
    });
    // Using the handlefireClick function on the map for fires after 1976
    map.on('click', 'fires-fill', (e) =>
        handleFireClick(e, 'feux_prov', 'FEUX_PROV', (properties) => properties.exercice)
    ); // Using the handlefireClick function on the map for fires before 1976
    map.on('click', 'fires-ancien-fill', (e) =>
        handleFireClick(e, 'feux_ancien', 'FEUX_ANCIENS_PROV',
            (properties) => properties.an_origine ?? properties.exercice)
    );
    // Turning the mouse into a pointer if it is over top a fire to show that it is clickable to the user 
    fireLayerIds.forEach((layerId) => {
        map.on('mouseenter', layerId, () => {
            map.getCanvas().style.cursor = 'pointer';
        });
        map.on('mouseleave', layerId, () => {
            map.getCanvas().style.cursor = '';
        });
    });
});
// Add map controls for fullscreen, zooming, rotation, and navigation.
map.addControl(new maplibregl.FullscreenControl());

// Show zoom buttons and compass/rotation controls.
map.addControl(new maplibregl.NavigationControl({
    visualizePitch: true,
    visualizeRoll: true,
    showZoom: true,
    showCompass: true,
}));

// Track the selected years and available years so the map layers can share one filter.
let selectedFireYears = [];
let availableFireYears = [];
let fireLayersLoaded = false;
// Keep applied size limits separate from the input fields until the user confirms them.
let selectedMinimumFireSize = null;
let selectedMaximumFireSize = null;
// Persist the user's applied size limits across page reloads.
const selectedFireSizeStorageKey = 'quebec-wildfire-selected-size';

/*
Function for updating the year filter on the map 
*/
function updateMapYearFilter(years, allYears = availableFireYears) {
    // Store the latest year selection and recompute the combined map filter.
    selectedFireYears = years;
    availableFireYears = allYears;
    updateMapFilters();
}

function updateMapFilters() {
    // Wait until fire layers exist before trying to change their filters.
    if (!fireLayersLoaded) return; // Don't continue if the fire layers can't load 

    // An empty selection matches no features; selecting every available year disables the year filter.
    const yearFilter = selectedFireYears.length === availableFireYears.length
        ? null
        : selectedFireYears.length === 0
            ? ['==', 1, 0]
            : [
                'in',
                ['to-string', ['get', 'exercice']],
                ['literal', selectedFireYears.map(String)]
            ];

    // Convert the hectare property to a number; missing values use -1 and fail nonnegative limits.
    const sizeValue = ['to-number', ['get', 'superficie'], -1];
    const sizeFilters = [];
    // Add whichever inclusive size limits the user has applied.
    if (selectedMinimumFireSize !== null) {
        sizeFilters.push(['>=', sizeValue, selectedMinimumFireSize]);
    }
    if (selectedMaximumFireSize !== null) {
        sizeFilters.push(['<=', sizeValue, selectedMaximumFireSize]);
    }

    // Combine active year and size conditions so each must match for a fire to remain visible.
    const filters = [yearFilter, ...sizeFilters].filter(Boolean);
    const filter = filters.length === 0
        ? null
        : filters.length === 1
            ? filters[0]
            : ['all', ...filters];

    // Apply the same combined conditions to both current and historical fire layers.
    fireLayerIds.forEach((layerId) => {
        if (map.getLayer(layerId)) {
            map.setFilter(layerId, filter);
        }
    });
}

// Find the filter controls in the page so handlers can read and update their state.
const filterToggleButton = document.getElementById('filter-toggle');
const filterPanel = document.getElementById('filter-panel');
const yearFilterToggleButton = document.getElementById('year-filter-toggle');
const yearPanel = document.getElementById('year-panel');
const sizeFilterToggleButton = document.getElementById('size-filter-toggle');
const sizePanel = document.getElementById('size-panel');
const sizeMinInput = document.getElementById('size-filter-input-min');
const sizeMaxInput = document.getElementById('size-filter-input-max');
const sizeFilterStatus = document.getElementById('size-filter-status');
const applySizeFilterButton = document.getElementById('apply-size-filter');
const clearSizeFilterButton = document.getElementById('clear-size-filter');
const layersFilterToggleButton = document.getElementById('layers-filter-toggle');
const layersPanel = document.getElementById('layers-panel');
const watershedsToggle = document.getElementById('watersheds-toggle');
const quebecBorderToggle = document.getElementById('quebec-border-toggle');
const filterHeader = document.getElementById('filter-header-h1');

function getSizeLimit(input) {
    // Treat an empty field as an omitted bound; otherwise convert the value to a number.
    return input.value === '' ? null : Number(input.value);
}
/* 
Function for saving the selected size filter as a storage key
*/
function saveSelectedFireSize() {
    try {
        // Using the local browser storage to save the key 
        localStorage.setItem(selectedFireSizeStorageKey, JSON.stringify({
            minimum: selectedMinimumFireSize, // Min size
            maximum: selectedMaximumFireSize, // max size 
        }));
    } catch (error) {
        console.error('Could not save the selected fire-size filter:', error);
    }
}
/*
MEMORY: Function for restoring the saved size filter and applying it to the map 
*/
function restoreSelectedFireSize() {
    let savedSize;
    try { 
        const storedValue = localStorage.getItem(selectedFireSizeStorageKey);
        if (storedValue === null) return; // If no saved value return and don't continue
        savedSize = JSON.parse(storedValue);
    } catch (error) {
        console.error('Could not read the saved fire-size filter:', error);
        return;
    }

    // Ignoring invalid data 
    const isValidLimit = (value) => value === null ||
        (typeof value === 'number' && Number.isFinite(value) && value >= 0);
    if (!savedSize || typeof savedSize !== 'object' ||
        !isValidLimit(savedSize.minimum) || !isValidLimit(savedSize.maximum) ||
        (savedSize.minimum !== null && savedSize.maximum !== null &&
            savedSize.minimum > savedSize.maximum)) {
        console.warn('Ignoring invalid saved fire-size filter.');
        return;
    }

    // Restore the applied bounds and show them in the controls
    selectedMinimumFireSize = savedSize.minimum;
    selectedMaximumFireSize = savedSize.maximum;
    sizeMinInput.value = selectedMinimumFireSize ?? '';
    sizeMaxInput.value = selectedMaximumFireSize ?? '';
}
/* 
Function for updating the size filter on the map 
*/
function updateSizeFilter() {
    // Clear old validation and status messages before checking the current inputs
    sizeFilterStatus.textContent = '';
    sizeMinInput.setCustomValidity('');
    sizeMaxInput.setCustomValidity('');

    // Validate that an number was entered and not text or a negative number
    if (!sizeMinInput.validity.valid || !sizeMaxInput.validity.valid) {
        sizeFilterStatus.textContent = 'Enter valid sizes of 0 hectares or more.';
        return;
    }

    // Rejecting the range if the min is bigger than the max 
    const minimumSize = getSizeLimit(sizeMinInput);
    const maximumSize = getSizeLimit(sizeMaxInput);
    if (minimumSize !== null && maximumSize !== null && minimumSize > maximumSize) {
        sizeMaxInput.setCustomValidity('Maximum size must be at least the minimum size.');
        sizeFilterStatus.textContent = 'Maximum size must be at least the minimum size.';
        return;
    }

    // Save the size bounds the user inputted 
    selectedMinimumFireSize = minimumSize;
    selectedMaximumFireSize = maximumSize;
    saveSelectedFireSize();
    updateMapFilters();
    // Displaying what sizes are shown on the map to the user so they know what they are looking at
    if (minimumSize !== null && maximumSize !== null) {
        sizeFilterStatus.textContent = `Showing fires from ${minimumSize} to ${maximumSize} ha.`;
    } else if (minimumSize !== null) {
        sizeFilterStatus.textContent = `Showing fires at least ${minimumSize} ha.`;
    } else if (maximumSize !== null) {
        sizeFilterStatus.textContent = `Showing fires up to ${maximumSize} ha.`;
    }
}

//MEMORY: Restore the saved size filter and apply iy to the map 
restoreSelectedFireSize();
if (selectedMinimumFireSize !== null || selectedMaximumFireSize !== null) {
    updateSizeFilter();
}
// Applying the size filter when the button is clicked 
applySizeFilterButton.addEventListener('click', updateSizeFilter);
// Clearing the size filter when the clear filter button is clicked 
clearSizeFilterButton.addEventListener('click', () => {
    sizeMinInput.value = '';
    sizeMaxInput.value = '';
    selectedMinimumFireSize = null;
    selectedMaximumFireSize = null;
    sizeMinInput.setCustomValidity('');
    sizeMaxInput.setCustomValidity('');
    sizeFilterStatus.textContent = '';
    saveSelectedFireSize();
    updateMapFilters();
});

// Show or hide the entire filter panel.
filterToggleButton.addEventListener('click', () => {
    filterPanel.hidden = !filterPanel.hidden;
    filterHeader.hidden = !filterHeader.hidden;
    filterToggleButton.classList.toggle('change', !filterPanel.hidden);
});

// Toggle the year filter controls.
yearFilterToggleButton.addEventListener('click', () => {
    yearPanel.hidden = !yearPanel.hidden;
});

// Toggle the size filter controls.
sizeFilterToggleButton.addEventListener('click', () => {
    sizePanel.hidden = !sizePanel.hidden;
});

// Toggle the controls for showing or hiding map overlays.
layersFilterToggleButton.addEventListener('click', () => {
    layersPanel.hidden = !layersPanel.hidden;
});

// Show or hide both watershed layers when the watershed checkbox changes.
watershedsToggle.addEventListener('change', () => {
    watershedLayerIds.forEach((layerId) => {
        if (map.getLayer(layerId)) {
            map.setLayoutProperty(layerId, 'visibility', watershedsToggle.checked ? 'visible' : 'none');
        }
    });
});
// Show or hide the Quebec outline when its checkbox changes.
quebecBorderToggle.addEventListener('change', () => {
    if (map.getLayer('quebec-border')) {
        map.setLayoutProperty( 'quebec-border', 'visibility', quebecBorderToggle.checked ? 'visible' : 'none');
    }
});

// Load available years, restore the saved year selection, and notify this module whenever it changes.
await initializeYearFilter(updateMapYearFilter);
