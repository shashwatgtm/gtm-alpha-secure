# QA1 listing change: prepared, not submitted

Status: needs owner yes to submit. Nothing here has been submitted to any directory or listing.

Why this file exists: the listing text (Appendix A4 of the 1.4.1 ChatGPT package: review test cases, default prompts and mcp.json) is not in this repository or in gtm-claude-skills. The QA report says the package is held on the owner's laptop. So the change is written out here for the owner to copy into the package.

Evidence (QA1, plugin QA of 24 Dec 2026): the review cases are named "Establish roadmap", "Position roadmap" and "Convert roadmap", and default prompt 3 is "Prepare a 30 day roadmap for establishing market traction." In this tool E is Ecosystem and ABM, P is Product-Led Growth, I is Inbound and Outbound and C is Community-Led.

## Changes to make in Appendix A4

| Item | Current text | New text |
| --- | --- | --- |
| Review case name | Establish roadmap | Ecosystem and ABM roadmap |
| Review case name | Position roadmap | Product-Led Growth roadmap |
| Review case name | Convert roadmap | Community-Led roadmap |
| Default prompt 3 | Prepare a 30 day roadmap for establishing market traction. | Prepare a 30 day roadmap for the Ecosystem and ABM motion. |

Each renamed case keeps its current tool call. Ecosystem and ABM sends primary_focus "E", Product-Led Growth sends "P" and Community-Led sends "C". 494ed051 already refused "Establish", "Position" and "Convert" as primary_focus ("primary_focus must be one of: E, P, I, C"). From branch claude/gtm-alpha-qa-fixes-20261225 the tool also reads the listed aliases and names them and the four motions in the refusal. The risk QA1 found is different: a model reading the old case names can choose E for "establishing". Only the renames above fix that.

## QA25, checked with QA1

The 1.4.1 package's mcp.json sets extensions["com.openai"].auth.type to "none" (QA report, verified in the held package). That file is not in this repository, so it could not be read again here. No change is proposed.
