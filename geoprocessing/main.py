'''
This file contains the main method for processing the data. 
I created this file to simplfying reproducability and to make it to easier to run the code. 
Previously, I had all the code in a juypter notebook but felt it was more professional, and far easier to make updates if it was all in one place.
Make sure you have downloaded all the necessary files, and have the saved in the same directorybefore running this file. 
'''
import functions
from pathlib import Path
import subprocess 

import geopandas as gpd 
import numpy as np 
import pandas as pd
import json as json

def main():

    data_dir = Path(__file__).resolve().parents[1] / "site" / "data"

    # Cleaning the FEUX_PROV file
    # Download feux_prov.gpkg from https://www.donneesquebec.ca/recherche/fr/dataset/feux-de-foret/resource/0e7f1c3b-5d8a-4f2e-9c6e-0f1b5e3c6f1a, and save under site/data
    file_name = str(data_dir / "FEUX_PROV.gpkg")
    layer = "FEUX_PROV"

    columns_to_drop = ["geoc_fmj", "origine", "an_origine", "perturb", "an_perturb", "met_at_str", "shape_length", "shape_area"]

    feux_prov_geojson_file = functions.file_to_cleaned_geoJSON(file_name, layer, columns_to_drop, 4326)

    # Creating pmtiles using tippecanoe 
    functions.geoJSON_to_pmtiles(feux_prov_geojson_file)

    # Cleaning the FEUX_PROV_ANCIEN file
    # Download the feux_anciens_prov.gpkg from https://www.donneesquebec.ca/recherche/fr/dataset/feux-de-foret/resource/0e7f1c3b-5d8a-4f2e-9c6e-0f1b5e3c6f1a, and save under site/data
    file_name = str(data_dir / "FEUX_ANCIENS_PROV.gpkg")
    layer = "FEUX_ANCIENS_PROV"

    columns_to_drop = ["geoc_fan", "origine", "an_origine", "met_at_str", "shape_length", "shape_area"]

    feux_prov_ancien_geojson_file = functions.file_to_cleaned_geoJSON(file_name, layer, columns_to_drop, 4326)

    # Creating pmtiles using tippecanoe 
    functions.geoJSON_to_pmtiles(feux_prov_ancien_geojson_file)

    # Creating the yearly counts json using yearly_counts
    functions.yearly_counts([feux_prov_geojson_file, feux_prov_ancien_geojson_file])

    # Creating a json file for Quebec border
    # Data from: https://www12.statcan.gc.ca/census-recensement/alternative_alternatif.cfm?l=eng&dispext=zip&teng=lpr_000b21a_e.zip&k=%20%20%20130596&loc=//www12.statcan.gc.ca/census-recensement/2021/geo/sip-pis/boundary-limites/files-fichiers/lpr_000b21a_e.zip
    province_border = str(data_dir / "lpr_000b21a_e")
    province_border_data = gpd.read_file(province_border)
    quebec_border = province_border_data.loc[province_border_data["PRENAME"] == "Quebec"].to_crs(epsg=4326)

    quebec_geometry = quebec_border.geometry.union_all()
    quebec_border = gpd.GeoDataFrame(
        {"PRENAME": ["Quebec"]},
        geometry=[quebec_geometry],
        crs=quebec_border.crs,
    )
    quebec_border["geometry"] = quebec_border.geometry.simplify(0.1)
    quebec_border.to_file(str(data_dir / "quebec_polygon.geojson"), driver="GeoJSON", index=False)
    quebec_geometry = quebec_border.geometry.iloc[0]

    # Cropping the watersheds in Canada to only include those that intersect with Quebec
    watersheds_in_canada = gpd.read_file(str(data_dir / "Watersheds_in_Canada.geojson"))
    # Making sure the crs is the same for both files
    if watersheds_in_canada.crs != quebec_border.crs: 
        watersheds_in_canada = watersheds_in_canada.to_crs(quebec_border.crs)
    # Keeping only the watersheds that intersect with Quebec
    watersheds_in_qc = watersheds_in_canada.loc[ watersheds_in_canada.geometry.intersects(quebec_geometry)].copy()

    # Saving it as a file 
    watersheds_in_qc.to_file(str(data_dir / "watersheds.geojson"), driver="GeoJSON", index=False)

if __name__ == "__main__":
    main() 
