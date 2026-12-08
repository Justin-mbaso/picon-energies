---
title: How to Size a Solar-Plus-Battery System for a Nigerian Home
slug: size-solar-battery-system-nigerian-home
excerpt: Size a home solar and battery system from your actual appliance use, outage needs and local solar data—not a rule-of-thumb inverter label.
category: content/insight-categories/solar-energy.json
author: Picon Editorial Team
status: Published
featured: false
tags:
  - solar sizing
  - battery storage
  - Nigerian homes
coverImage: /uploads/insights/solar-installation-onitsha-nigeria.webp
imageAlt: Workers preparing solar panels and equipment at a home in Onitsha, Nigeria
publishedDate: '2026-12-08T00:00:00+01:00'
updatedDate: '2026-12-08T00:00:00+01:00'
seoTitle: How to Size Solar Panels and Batteries for a Nigerian Home
seoDescription: A practical guide to estimating home energy use, battery capacity, solar array size and inverter power for a Nigerian home.
---

A solar system that looks large on paper can still disappoint if its battery runs out before morning or its inverter trips when the fridge and pump start together. The way to avoid that mismatch is to size each part against the job it must do: the energy your home uses, the hours you need backup, the solar resource at your location and the appliances that may run at the same time.

This guide walks through a first-pass estimate for a Nigerian home. It is a planning method, not a final electrical design: an installer still needs to check the site, equipment datasheets, wiring, protection and applicable requirements.

## Start with the service you need

Decide what the system should keep running. A modest backup system for lights, fans, internet and refrigeration is a different project from whole-home backup that includes air-conditioning, electric cooking, water heating or a borehole pump.

Write down which circuits are essential, which can be switched off during an outage, and how long each should run. If you have recent prepaid-meter records or generator fuel logs, use them as a cross-check. A monthly bill alone will not show which appliances run together or how much energy you want the battery to supply overnight.

## Build an appliance and energy list

For each appliance, record its rated or measured watts, how many hours it runs, and whether it has a motor or compressor. Estimate daily energy with:

**Energy (kWh) = power (W) × hours used ÷ 1,000**

For example, a 60 W fan used for 8 hours consumes about 0.48 kWh. For several identical appliances, multiply by their number. Add the results to estimate daily use, then make a separate list for the loads you expect to run from the battery during an outage.

Nameplate power is only a starting point. Fridges cycle on and off, pumps may have a high starting surge, and air-conditioner demand depends on the unit and conditions. A plug-in energy meter or an electrician's measurements can improve the estimate. Keep a simple hourly schedule too: daytime use can be served directly by solar, while evening and overnight use usually depends more on stored energy.

### Worked example: an essential evening load

Suppose the outage plan covers a fridge estimated at 1.2 kWh over the evening and night, two fans using 0.72 kWh together, lights using 0.20 kWh and a router using 0.14 kWh. The total is about **2.3 kWh**. These figures are illustrative; measure your own appliances and hours.

## Estimate the battery energy you need

Battery capacity answers: **how much energy can the system deliver over time?** It does not answer how many appliances can run together; that is a power question for the inverter.

If the battery datasheet gives nominal capacity, a first-pass estimate is:

**Nominal battery capacity (kWh) = battery-supplied AC energy (kWh) ÷ (planned depth of discharge × battery-to-AC efficiency)**

Using the example's 2.3 kWh and illustrative assumptions of 80% planned depth of discharge and 90% conversion efficiency gives about **3.2 kWh nominal** (2.3 ÷ 0.8 ÷ 0.9). Those percentages are examples, not universal recommendations. Follow the battery manufacturer's usable-capacity and operating limits. If the datasheet already states usable energy, do not apply the depth-of-discharge factor a second time; account for conversion losses consistently.

Then ask whether you need a reserve for longer outages, cloudy days or ageing. More autonomy means more storage and cost. A battery sized for one night's essential loads does not promise several days of whole-home backup. The [National Renewable Energy Laboratory's battery performance guide](https://www.nrel.gov/docs/fy19osti/73822.pdf) explains that depth of discharge, operating temperature and cycling affect battery performance and should be considered alongside the product warranty.

## Size the solar array for your location

Solar-panel capacity is measured in kilowatts-peak (kWp); energy produced over a day is measured in kilowatt-hours (kWh). A useful location-specific starting point is the Global Solar Atlas's **specific PV output (PVOUT)**, shown in kWh per kWp. Select your actual location and inspect monthly data, not just the Nigeria-wide map: output varies by place and season. The Atlas describes its figures as modeled long-term averages, so they are estimates rather than a guarantee for a particular roof.

A simple first pass is:

**PV array (kWp) ≈ target solar energy per day (kWh) ÷ local daily PVOUT (kWh/kWp)**

For illustration, if the target were 8 kWh of solar energy a day and the selected site's planning value were 4 kWh/kWp/day, the arithmetic gives 2 kWp. That is a starting estimate, not a complete design. The final array also has to serve daytime loads, recharge the battery after use, account for system and battery losses, and meet the target in the weaker month you care about. Use the Atlas's monthly profile and a proper system model to check those conditions. The [Global Solar Atlas](https://globalsolaratlas.info/map?c=9.081999%2C8.675277%2C5&r=NGA) provides location-based solar-resource and PV-potential layers; the [World Bank's overview of the Atlas](https://www.worldbank.org/en/topic/energy/publication/solar-photovoltaic-power-potential-by-country) explains the resource and modeled-potential approach.

Shade from trees, nearby buildings, roof equipment or dust can reduce real output. Have the installer assess the roof, panel orientation, shading, temperature and cable runs. Do not select a panel count from annual averages alone if your priority is dependable supply in a particular rainy or low-output period.

## Choose inverter power for simultaneous loads

Inverter rating answers: **how much power can run at once?** Add the watts of the appliances that may operate simultaneously on the backed-up circuits. Then check the inverter's continuous rating, short-duration surge rating, output voltage and compatibility with the battery. Motors and compressors—including some pumps, fridges and air-conditioners—can draw more power when starting than while running.

A 5 kWh battery is an energy store; it does not automatically mean the inverter can start a large pump. Likewise, a powerful inverter cannot supply energy the battery or panels do not have. The [U.S. Department of Energy's storage overview](https://www.energy.gov/cmei/systems/solar-integration-solar-energy-and-storage-basics) distinguishes storage energy capacity from power capacity. For backup during a grid outage, confirm that the inverter is designed and configured to operate with the grid absent; ordinary grid-tied solar by itself may shut down during an outage. See the Department of Energy's guide to [solar and resilience](https://www.energy.gov/cmei/systems/solar-and-resilience-basics).

## Check the whole system as one energy balance

Before choosing equipment, review a typical day hour by hour:

1. How much solar energy is available in the design month?
2. Which loads use that energy directly during daylight?
3. How much energy must be stored for evening and overnight use?
4. Can the array serve those loads and recharge the battery with the expected losses?
5. Can the inverter and battery deliver the peak and starting power of the selected appliances?

This check catches common mismatches: enough panels but too little storage, a large battery that rarely recharges, or an inverter that cannot start a motor. If the system is meant to work through consecutive low-solar days, model that period explicitly and agree which loads will be curtailed.

## Include grid charging and a generator honestly

If the grid is available for part of the day, decide whether it may recharge the battery, run the loads directly, or both. That choice changes the energy balance and the bill. A generator may cover an extended outage or help recharge storage, but the inverter and changeover arrangement must explicitly support that operating mode. Ask the designer to document source priority, charging limits, generator loading, fuel use and what happens when either source returns. Never assume that connecting a generator to an inverter input is safe without checking the exact equipment manuals and site wiring.

Try the [Picon Solar Calculator](/solar-calculator) with your own appliance list and selected backup duration. Its results are preliminary; [request a site assessment](/contact) before purchasing equipment. If keeping power through a grid outage is your main goal, read [what solar panels need to work during an outage](/insights/will-solar-panels-work-during-a-power-outage-nigeria).

## What to ask an installer to show you

Ask for the appliance and hourly-load assumptions, the local solar-data source and design month, the battery's nominal and usable energy, the inverter's continuous and surge ratings, and the estimated energy balance for both ordinary and outage days. Request the equipment datasheets, protection and earthing design, battery operating and temperature requirements, warranty conditions, and a commissioning plan. Confirm that the proposed equipment works together as a system and that the installer has accounted for your roof and electrical panel.

## Conclusion

Size a solar-plus-battery system from measured loads and the backup service you expect. Calculate battery energy for the loads and hours it must cover, use local monthly solar data to estimate the array, and size inverter power for the appliances that can run or start together. Treat online maps and example calculations as planning inputs, then have a qualified installer verify the final design against the site and equipment specifications.

## Sources and further reading

- [Global Solar Atlas: solar-resource and PV-potential map](https://globalsolaratlas.info/map?c=9.081999%2C8.675277%2C5&r=NGA)
- [World Bank: Solar Photovoltaic Power Potential by Country](https://www.worldbank.org/en/topic/energy/publication/solar-photovoltaic-power-potential-by-country)
- [NREL: Best Practices for Operation and Maintenance of Photovoltaic and Energy Storage Systems](https://www.nrel.gov/docs/fy19osti/73822.pdf)
- [U.S. Department of Energy: Solar Integration—Solar Energy and Storage Basics](https://www.energy.gov/cmei/systems/solar-integration-solar-energy-and-storage-basics)
- [U.S. Department of Energy: Solar and Resilience Basics](https://www.energy.gov/cmei/systems/solar-and-resilience-basics)
