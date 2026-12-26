# Estimate what you could build

Select a building or an empty lot in the [street viewer](https://burhanazeem.github.io/open-cambridge/walk.html#F_766939_2960510~row-6156) and choose **Estimate what you could build**. **Estimate** hides the mapped buildings on that parcel. **With today’s building** shows them inside a translucent estimate. Click the ground from Rooftops to select an empty lot.

Teal shows estimated base dimensions. Amber marks additional height subject to conditions. Either color can still require affordable units, other approvals or a smaller design. The model uses one assessing parcel and cannot establish the legal lot, a buildable design or a right to demolish.

At 2336 Massachusetts Ave (F_756426_2969462), the MAS-12 shape changes to amber above 85 ft. Inclusionary housing also applies above seven stories, even below 85 ft. Above eight stories or 100 ft the estimate also assumes qualifying active uses. Cambridge Street has a separate inclusionary trigger above six stories or 75 ft. The viewer applies these tests to the existing district stacks under §§17.704.2.2 and 17.804.2.2. The mesh cannot count stories. See the card for conditions on open space and upper floors.

## Rebuild it

[data/zoning-rules.csv](data/zoning-rules.csv) has one row for each of the 57 base districts on the City's map, with its section, ordinances and effective date. [envelopes.py](envelopes.py) applies those rows to the parcels.

```sh
python3 envelopes.py --fetch   # download the ordinances, rewrite the rules table, then draw every lot
python3 envelopes.py           # draw every lot from the saved table
python3 envelopes.py --check   # compare the viewer files with the table, offline
```

The first two need the packages in requirements.txt and the internet. `--fetch` also needs `pdftotext` from Poppler. It downloads ten City PDFs and stops if any differs from the version we read. After changing viewer code, run `python3 street_build.py`.

- **Read by the script:** 29 districts from Table 5-1 in [Ordinance 2025-1](https://www.cambridgema.gov/~/media/files/cdd/zoningdevel/amendments/2024/multifamilyhousing/250210ord20251multifamilyhousingzoningpetitionpartoneordainedasamendedfeb102025final.pdf).
- **Read by hand:** the Cambridge Street, Massachusetts Avenue and special districts. These are interpretations. `READ` in envelopes.py records the section behind each one, and they need a second reader.

The City's [list of adopted amendments](https://www.cambridgema.gov/cdd/zoninganddevelopment/zoning/amendments/adoptedzoningamendments) was checked on December 25, 2026. Ordinances 2026-05 and 2026-06, adopted September 14, 2026, were the latest to change housing limits. The script does not discover new amendments. Check that list, then update `ORDINANCES`.

## How a shape is drawn

1. Cut the parcel where base districts meet. Each piece keeps its own height. Pieces under 1% of the lot are ignored.
2. Find street frontage. A lot line faces a street when no other lot touches it and a clear line reaches a City centerline within 75 feet, or when it meets a private way.
3. Remove front yards along every street and side or rear yards along other lot lines. Overlay front yards on the parkways, Memorial Drive and Prospect Street are included.
4. Stack the height tiers, with the upper-story step-backs written for the Cambridge Street and Massachusetts Avenue districts.
5. Omit components that disappear after a 5 ft inward buffer. This display filter can hide narrow options.

Housing has no floor area limit in the base districts drawn here (§5.25.4), so height, yards and open space set the size.

## What the shape leaves out

- **Open space.** The required share is stated in the card and not carved out. One building often cannot fill the shape.
- **Larger with other rules.** The Affordable Housing Overlay, planned unit developments and special permits can allow more. MAS-18, for example, allows 18 stories only by special permit.
- **Smaller yards.** Front yards may shrink to match neighbors, and side yards may shrink at a shared wall (Table 5-1, footnotes 3 and 4).
- **Districts that need more work.** MXD, ASD, CRDD, SD-3, SD-6 and SD-12 are not drawn, and the card says why. Open Space does not allow housing.
- **Other limits.** The 15,000 square foot floor limit above 100 feet, the 25-foot extension of a district into a split lot (§3.32.1), flood, historic and conservation review, building code and existing easements are not applied. Neither are limits for uses other than housing.
- **Lots without 20 feet of mapped frontage.** The card flags them for review under §5.21.2, which has exceptions.
- **Lots behind a main street.** The active-use height limit is applied to parcels that touch the street. Check the applicable frontage and qualifying ground-floor area within 50 feet of the primary street for a specific project.

Areas and yards come from the City's parcel polygons, which are not surveys. See [the parcel notes](PARCELS.md). 112 Berkshire Street is a useful check. Its lot is about 48 by 152 feet, and yards of 10 feet in front and 5 feet elsewhere leave about 38 by 137.

## Compare a proposal

Uncheck **Show conditional height** to see only base tiers. The comparison uses the highest drawn portion, so heights on a split lot need not apply across the lot. Area budgets use the displayed tax lot area and round upward to whole square feet. No particular open space layout is implied.

**Compare housing scenarios** gives a height-only reference under [§11.207.5.2.1(a) and (c)](https://library.municode.com/ma/cambridge/codes/zoning_ordinance?nodeId=ZOOR_ART11.000SPRE_11.200INZOINHO). The separate 100% Affordable Housing Overlay (AHO) replaces district dimensions. It starts at 9 stories and 100 ft below a district residential maximum of 75 ft, or 13 stories and 150 ft at or above it. No reference is selected on splits or when the modeled district limits straddle that threshold. Qualification, special corridor and square allowances, other increases, yards and existing-building provisions need individual review. The ordinary footprint is never extruded as an AHO proposal.

Enter proposed stories, height, net new units and new residential area to screen common [inclusionary triggers](https://www.cambridgema.gov/cdd/housing/fordevelopersandpropmanagers/inclusionarydevelopers). The inputs stay in the card and do not change the drawing. A project can independently trigger inclusionary review at 10 new units or over 10,000 ft². District-specific conditions still apply.

## Parcel site checks

The optional site card screens FY2027 assessing parcels against [City of Cambridge GIS data at ffae9d5](https://github.com/cambridgegis/cambridgegis_data/tree/ffae9d5cc55c6fa295abd7a7a83ee7f1b8853c91). See the [City data license](https://github.com/cambridgegis/cambridgegis_data/blob/ffae9d5cc55c6fa295abd7a7a83ee7f1b8853c91/LICENSE.md). Seven layers cover 1% and 0.2% flood hazards, wetlands, historic districts, neighborhood conservation districts, landmarks/easements and special permit areas. A case can be withdrawn or denied. Confirm the actual decision. The 0.2% layer also includes AE polygons, so only the explicit 0.2% subtype is used there.

The script projects longitude/latitude to Massachusetts Mainland US survey feet (EPSG:2249). An overlap of at least one square foot flags a parcel. This is a map tolerance. Wetlands also get a 100-foot proximity screen. Neither a hit nor a miss determines jurisdiction. No footprint is cut. Check current [Conservation Commission requirements](https://www.cambridgema.gov/services/conservationcommission), including floodplains and riverfront areas, and [2070 precipitation and coastal flood elevations](https://www.cambridgema.gov/cdd/zoninganddevelopment/sustainabledevelopment/climateresiliencezoning) separately. FEMA flood polygons do not determine the City's future design elevations.

To regenerate, install requirements.txt and pyproj==3.8.0, then run python3 site_checks.py followed by python3 street_build.py. The script can also read the same seven pinned files by basename with --cache DIRECTORY. An offline python3 site_checks.py --check verifies revision, parcel inputs and layer list. For a browser check, install Playwright and Chromium, serve the repository at 127.0.0.1:8000, then run node viewer/envelope.e2e.cjs http://127.0.0.1:8000 /path/to/screenshots. Screenshots are review artifacts, outside the production viewer.
