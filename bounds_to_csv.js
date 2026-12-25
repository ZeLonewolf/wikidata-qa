const axios = require('axios');
const qs = require('qs');  // Required for proper query string formatting
const fs = require('fs');

async function saveBoundariesWithinToCSV(osmRelationID) {
    console.log(`Query overpass for boundaries within r${osmRelationID}`);
    const overpassUrl = 'https://overpass-api.de/api/interpreter';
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
    const maxAttempts = 5;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        try {
            const response = await axios.post(overpassUrl, qs.stringify({ data: query }), {
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                    'User-Agent': 'wikidata-qa/1.0 (https://github.com/ZeLonewolf/wikidata-qa)'
                }
            });
            console.log(`Received ${response.data.length} bytes from Overpass`);
            saveToFile(osmRelationID, response.data);
            console.log(`Saved overpass results for boundaries within r${osmRelationID}`);
            return;
        } catch (error) {
            const status = error.response ? error.response.status : null;
            const retryable = !status || status === 429 || status >= 500;
            console.error(`Error fetching data (attempt ${attempt}/${maxAttempts}):`, error.response ? error.response.data : error);
            if (!retryable || attempt === maxAttempts) {
                throw error;
            }
            const delayMs = 5000 * Math.pow(2, attempt - 1) + Math.floor(Math.random() * 2000);
            console.log(`Retrying Overpass query in ${delayMs}ms...`);
            await new Promise(resolve => setTimeout(resolve, delayMs));
        }
    }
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
