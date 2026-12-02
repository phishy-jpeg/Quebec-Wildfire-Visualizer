# Quebec Forest Fire Visualizer
The Quebec Wild Fire Visualizer allows users to see all recorded wildfires in the province of Quebec since 1885. Users are able to filter fires by year as well as size and view a corresponding graph showing how many fires/hectared burned per year. 

This repository contains the code both for displaying the site (/site), as well as the data processing information (/geoprocessing).

**Github pages link:** https://phishy-jpeg.github.io/Quebec-Wildfire-Visualizer
**My github repo link:** https://github.com/phishy-jpeg/Quebec-Wildfire-Visualizer

## Problem
Wildfires are becoming increasingly common year after year as the climate warms. While it is very easy to find graphs online about this, resources to visualize it spatially are limited. This site aims to be a tool for people interested in conservation, to be able to visualize the effects of wildfires over the years. 

## Audience
This map is aimed at people interested in conservation (specifically in Quebec) but does not require previous scientific knowledge.

## Core Action
View all historic wildfires in Quebec and be able to filter them by year. 

## Not in this iteration / boundary 
This iteration does not included the following functions, but they will hopefully be included in the next version: 
- Data for the rest of Canada
    - As of right now the site only shows data in the Quebec but I am working on adding data from the rest of Canada. 
- A french version of the site
    - I am currently working on a french version of this site, to make the site accessible to everybody in the province of Quebec. 

## A3: 2 new data sets and 2 new features
### Data set 1: Forest Fires before 1976 (1975 - 1885).
- File for preprocessing: notebooks/functions.py
    - I turned the forest fire data into pmtiles so they can run serverless.
    - Explanation: I used python to preprocess my data similar to the labs (changed the ESPG, got rid of unnecessary columns, and turn it into a geojson). I then used the tool tippecanoe from the terminal (although I included the terminal command in the python, for documentation), to turn my geojson into a .pmtiles, which are able to run serverless.  
- File for adding to my map: site/js/index.js
    - Lines: 172 - 132 (adding the layer) & 163 - 189 (adding the fire info when the user clicks the polygon).
    - Explanation: Adds the dataset using maplibre as demonstrated in the labs (create new source then create new layer)
### Data set 2: Quebec Watersheds. 
- File for preprocessing: notebooks/watershed.ipynb
    - The original file was for all of Canada, so I kept only the features that intersected with my quebec polygon. 
- File for adding to my map: site/js/index.js
    - Lines: 37 - 83 (Adding the layer and adding a pop up with information when the user clicks the polygon).
    - Explanation: Adds the dataset using maplibre as demonstrated in the labs (create new source then create new layer)

### Feature 1
Ability to enter the dates as a text input range rather than through clicking individual boxes. 

I added this feature to improve the user experience of the site. Many of the comments on my MVP, involved the difficulty in using the year search function. This feature allows users to have better control of the map, and greatly improves the overall functionality of my site. 

- File where this feature happens (main function): site/js/year-filter.js (This features works on 2 pages (charts and the map) so it's not in one pages js.)
    - Lines: The whole file.

I know that this feature worked when I was able to enter a year range, and saw the map and corresponding graph (feature 2) update in real time.

#### Test Edge Cases
| Test Case | Result | What Happened | 
|---|---|---|
| 1. User does not enter an integer value | Passed | A warning pops up saying the user must enter a valid year| 
| 2. The user enters a from year that is higher than the to year (ex. from 2025 to 1990) | Passed | A warning pops up saying the user must enter a to year that is larger than the from year | 
| 3. A user enters an invalid year (ex. 1700) | Passed | A pop up comes up telling the user to enter a year from 1885 to 2025| 

### Feature 2
A corresponding graph, that shows how many hectares burned each year, and how many individual fires happened each year. 

I added this feature because I found that without additional visualization, my website was lacking in its ability to do its primary function (ie. show the increase in wildfires over the years, in a visual way). This feature improves the ability for my website to tell a story. 

- File where this feature happens: site/js/graphs.js
    - Lines where this feature happens: The whole file, but it also uses the site/js/year-filter.js file.
    - I created a graph and then I created the layers I wanted (individual fire, and hectares burned). After that the chart takes the data from the *hecataresCountByYear* and *fireCountByYears* variables, as the dataset (which is from a dataset I created site/data/fire_counts_by_year.json, that I turned into a variable), and filters those by the *years* variable, which holds which years the user has selected. 

### One thing not fully understood from A3
How does the years selected keep synchronized across both the graph and the map?

**Edge case:** The user input for this feature is the same as in feature 1 (sorting the results by a year range), so the edge cases are identical. 

## Pre-flight report 
| Check | Result | What I did |
| --- | --- | --- |
| 1. Cold start | Pass | No errors appeared in the cold start. No need to updated anything |
| 2. Read every label | Half pass: thing showed up with a result like null, but due to the size of my dataset I couldn't click on everything | I didn't have to change anything |
| 3. Ask twice | Pass: I entered to and from data with the same number twice | Nothing happened, after doing this check. I did not have to change anything. |
| 4. The edge | Pass: I entered invalid years (from 1500 to 3000) | Nothing updated on the map, but a popup comes up saying "Please enter years from 1885 to 2025" |
| 5. The data does not come | Fault: I did not a warning about data loading to the user | I need to add something that will alert the user that the data isn't loading |
| 6. On a phone (size view and my phone) | Passed: I viewed the website on my phone | I changed the layout of my map completly. It is now default full size, without large margin on the side of it. |
| 7. Mouse in my pocket | Pass: I b throught the filters | It worked and I didn't have to change anything |
| 8. Accessibility audit | Pass: 91% | I did the accessibilty audit in developer tools and got a 91%, I did not have to change anything. |

## Next Additions
1. Redo my Juypter notebooks, to run as one app.py file, and make sure my code is as efficient as can be (my notebooks are currently very messy)
2. Improve site usability based on the results for the testing session. 
3. Add data for the rest of Canada, and allow the user to sort by province (this may be done after the class is done.)

## A3 Part 3: Fix 
Evidence: Both of my two single testers were unable to complete the task, without further guidance or explanation for me. 

|#| What they did (evidence) | What I expected | Severity | My Change | Recheck Result | 
|-----|-----|------|------|------|------| 
| 3 | Looked around the map, went to the graphs page, looked around, clicked on the graph, and saw it says number of fires each year, but could not find the total amount of fires over the time span. | The user would scroll down in the filters tab and see the full number of fires that happened over the selected years. | 3 | I moved the "Total fires" and "Total hectares burned" boxes from their hidden placement in the filter section, to a clear spot on the map. | I asked a new classmate who had not used my site before to complete the task. The classmate was able to complete the task quickly and with no issues. **FIXED**| 

## What my map remembers
For lab 9 I chose *lane B2*. Once the user zooms into a certain fire, that view/zoom level will be saved by the browser, allowing the user to reload the page, but stay at that same map view. I chose this path since users of my map are likely to be looking at specific areas, whether that is an area they are researching or the area they live. With this addditions users are able to save where they are looking, without searing for that specific fire again. *To clear the current zoom level* there is a clearly visible "reset view" button, that once clicked will take the user back to the default zoom that looks over the entire province.

### How it works (what I understand)
For this implementation the *remember.js* file does the work (specifically the *rememberView()* function). The data for this feature, is stored in the *user's browser*, making the implementation simple, with no need for logins and a server. 

The function creates a local storage key that is saved in the *user's browser* with the current zoom level and centre. When the site is loaded the function checks for the local storage key. If the key doesn't exist the site defaults back to the default zoom.

## AI Disclosure 
**Lane:** Blue, bring your own agent
**Tool:** Github Copilot in VS Code

**How I used it**
For my final project I used AI in a very similar way to the previous assignments.
I used AI alot for writing monotonous code. This includes most of the CSS. I created an initial style I want, so basic colour, a simple layout, and the font I wanted to use. After I decided what I wanted I had the AI copy the style for the rest of the pages.
I additionally used AI to help me write my main.py file. While the vast majority of that code I did myself, since I wanted it to be as simple as possible there were some points I was getting stuck with syntax errors or logic errors and had AI help me fix those. Below is a detailed chart of what I kept vs. what I rejected. 
Lastly, I used AI to write some of the javascript. I used it for creating the filter panel since that code would have been difficult to create initially myself. I made sure to read through the code so I understood what is happening, with the code. AI just made the process alot faster. 

| What I kept | What I rejected |
| ----------- | --------------- | 
| - Fixes to syntax errors <br> - Style changes that were what I wanted <br> - Javascript code that worked and was what I wanted with nothing exra <br> | - Code that added features I didn't ask for <br> - Style changes that were overly stylish (I wanted a basic site) <br> - Text additions to the page <br> - Javascript code that wasn't fully functional after testing|

**Synthesis**
While I used AI in the project, I did not blindly keep all changes. I made sure to review all changes before accepting, as well as tested the page after accepting the changes before I kept them. There was lot's of back of forth to make sure it was what I wanted, and not just an AI app. 



## Sources and Data 
### Forest Fires
- **Source:** Ministère des Ressources naturelles et des Forêts (MRNF), https://www.donneesquebec.ca/recherche/dataset/feux-de-foret
- **License:** CC BY 4.0.
### Quebec Provincial Border
- **Source:** Stastics Canada, https://www12.statcan.gc.ca/census-recensement/2021/geo/sip-pis/boundary-limites/index2021-eng.cfm?Year=21
- **License:** Statistics Canada Open LIcense
### Watersheds in Canada
- **Source:** Esri Canada Education and Research, https://hub.arcgis.com/maps/12b6e33d5a754c92b97ae5d0fed6940a/about
- **License:** Creative Commons Attribution 2.5 Canada License
### Base Map
- **Source:** MapLibre, https://styles.maptoolkit.org/summer.json 
- **License:** CC BY 4.0
