'''
This file contains all the supporting functions needed to process the sites data. 
'''

from pathlib import Path
import subprocess 

import geopandas as gpd 
import numpy as np 
import pandas as pd
import json as json

'''
Function for cleaning a file and turning it into a geoJSON.
file_name: The file path to the gpkg you would like to turn into a file_name.
[Optional] layer: The layer in your file, you would like to be parsed (necessary if you are using a gpkg). 
[Optional] Columns_to_drop: This argument is a list of all the columns you would like to be dropped in your geoJSON.
[Optional] espg: The ESPG you would like you geoJSON to be in. 
'''
def file_to_cleaned_geoJSON(file_name, layer=None, columns_to_drop=None, espg=None):
    # Reading the gpkg file
    file = gpd.read_file(file_name, layer=layer)
    
    # Dropping the unnescary columnd
    if columns_to_drop is not None:
        for column in columns_to_drop:
            file = file.drop(
                columns=[column]
            )
    # Changing the projection 
    if espg is not None: 
        if file.crs != espg:
            file = file.to_crs(epsg=espg)

    # Simplifying the geometry 
    file["geometry"] = file.geometry

    # Saving the file as a geoJSON 
    file.to_file(f"{file_name.split('.')[0]}.geojson", driver="GeoJSON", index=False)

    return f"{file_name.split('.')[0]}.geojson"

''' 
Function fo rcreating a JSON file of the yearly counts for amounts of individual fires and total hectares burned.
You can submit multople files, and they will all be inputted into the same JSON but make sure that year is lablled 'exercise' and borders is 'superficie'
file: A list of files you would like to input for the yearly counts. 
'''
def yearly_counts(files):
    yearly_count = {}

    if not files:
        raise ValueError("At least one input file is required.")

    for file in files:
        fire_data = gpd.read_file(file)

        for _, row in fire_data.iterrows():
            key = row['exercice']
            if key in yearly_count:
                yearly_count[key]['fires'] += 1
                yearly_count[key]['hectares'] += row['superficie']

            else:
                yearly_count[key] = {'fires': 1, 'hectares': row['superficie']}

    output_path = Path(files[0]).resolve().parent / "fire_counts_by_year.json"
    with output_path.open('w') as f:
        json.dump(yearly_count, f)
    
    return yearly_count
''' 
This function is for creating pmtiles out of a geojson file using tippecanoe. The pmtile files will save to the directory your orignal file is located in. 
Make sure you have already installed tippecanoe on your machine, then you can run this. 
geojson_file: the path name to the file you wish to turn into pmtiles.
NOTE: This function will take a while to run, so don't be suprised. The current zoom is from 1 to 16, but you could go lower. 
'''
def geoJSON_to_pmtiles(geojson_file):
    subprocess.run(
        [
            "tippecanoe",
            "--projection=EPSG:4326",
            "-z16", 
            "-Z1",
            "--generate-ids",
            "--force",
            "-o",
            f"{geojson_file.split('.')[0]}.pmtiles",
            geojson_file,
        ],
        check=True,
    )

