"""Agent half of the Usagecast desktop plugin: ships the skill that tells the agent about ::usage."""
from pathlib import Path


def register(ctx):
    ctx.register_skill("usagecast", Path(__file__).parent / "skills" / "usagecast" / "SKILL.md")
