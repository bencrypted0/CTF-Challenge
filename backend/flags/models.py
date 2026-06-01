from pydantic import BaseModel


class FlagSubmission(BaseModel):
    flag_string: str


class FlagCreate(BaseModel):
    flag_name: str
    flag_string: str
    points_value: int
    domain: str
    is_grand_flag: bool = False
