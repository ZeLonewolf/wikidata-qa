const axios = require('axios');
const qs = require('qs');  // Required for proper query string formatting
const fs = require('fs');

// Public Overpass instances with global or North America coverage and no API key.
// overpass.kumi.systems is the former name of overpass.private.coffee and is listed
// separately because the two hostnames can still answer independently.
const OVERPASS_ENDPOINTS = [
    'https://overpass-api.de/api/interpreter',
    'https://overpass.private.coffee/api/interpreter',
    'https://overpass.kumi.systems/api/interpreter',
    'https://maps.vk.com/osm/tools/overpass/api/interpreter',
    'https://ovp.dresel.systems/api-na/interpreter'
];

function isOverpassCsv(data) {
    return typeof data === 'string' && data.startsWith('@id');
}

async function saveBoundariesWithinToCSV(osmRelationID) {
    console.log(`Query overpass for boundaries within r${osmRelationID}`);
    const relationid = Number(osmRelationID) + 3600000000;
    const query =
    `[timeout:180][out:csv(::id,::type,type,wikidata,wikipedia,admin_level,boundary,name,"name:en",fixme,alt_name,official_name,short_name,old_name,place,border_type,count_admin_centre;true;',')];
area(id:${relationid})->.a;
(
  rel[boundary=administrative][admin_level~"^7|8|9$"](area.a);
  rel[boundary=administrative][admin_level=6][border_type~city](area.a);
  rel[boundary=census](area.a);
  rel[boundary=statistical][border_type=census_designated_place](area.a);
  rel[type=boundary][!boundary](area.a);
);

convert relation ::=::, ::id=id(),
    count_admin_centre=count_by_role("admin_centre");

(
  ._;
  way[boundary=administrative][admin_level~"^7|8|9$"](if:is_closed())(area.a);
);

out;`;
    const startIndex = Number(osmRelationID) % OVERPASS_ENDPOINTS.length;
    const maxRounds = 3;
    let lastError;

    for (let round = 1; round <= maxRounds; round++) {
        for (let offset = 0; offset < OVERPASS_ENDPOINTS.length; offset++) {
            const overpassUrl = OVERPASS_ENDPOINTS[(startIndex + offset) % OVERPASS_ENDPOINTS.length];
            try {
                console.log(`Trying ${overpassUrl} (round ${round}/${maxRounds})`);
                const response = await axios.post(overpassUrl, qs.stringify({ data: query }), {
                    timeout: 200000,
                    headers: {
                        'Content-Type': 'application/x-www-form-urlencoded',
                        'User-Agent': 'wikidata-qa/1.0 (https://github.com/ZeLonewolf/wikidata-qa)'
                    }
                });
                if (!isOverpassCsv(response.data)) {
                    throw new Error(`Overpass response from ${overpassUrl} was not CSV`);
                }
                console.log(`Received ${response.data.length} bytes from ${overpassUrl}`);
                saveToFile(osmRelationID, response.data);
                console.log(`Saved overpass results for boundaries within r${osmRelationID}`);
                return;
            } catch (error) {
                lastError = error;
                const status = error.response ? error.response.status : null;
                const retryable = !status || status === 406 || status === 429 || status >= 500 || !error.response;
                console.error(`Error fetching data from ${overpassUrl}:`, error.response ? error.response.data : error.message);
                if (!retryable) {
                    throw error;
                }
            }
        }

        if (round < maxRounds) {
            const delayMs = 5000 * Math.pow(2, round - 1) + Math.floor(Math.random() * 2000);
            console.log(`All Overpass endpoints failed in round ${round}; retrying in ${delayMs}ms...`);
            await new Promise(resolve => setTimeout(resolve, delayMs));
        }
    }

    throw lastError;
}

// Function to save data to a CSV file
function saveToFile(osmRelationID, data) {
    const fileName = `output/${osmRelationID}.csv`;
    fs.writeFileSync(fileName, data, (err) => {
        if (err) {
            console.error('Error writing to file:', err);
        } else {
            console.log(`Saved data to ${fileName}`);
        }
    });
}

module.exports = { saveBoundariesWithinToCSV }
